import secrets
import string
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Count, F, Q, Sum
from django.db.models.functions import TruncMonth
from django.shortcuts import get_object_or_404
from django.utils.dateparse import parse_date
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from . import payments
from .models import Booking, Hotel, Payment, RoomType
from .planner import plan_trip
from .serializers import (BookingSerializer, HotelDetailSerializer, HotelListSerializer, HotelWriteSerializer,
                          RegisterSerializer, RoomTypeSerializer, UserSerializer)

User = get_user_model()


def _dates(request):
    ci, co = parse_date(request.query_params.get('check_in') or ''), parse_date(request.query_params.get('check_out') or '')
    return (ci, co) if ci and co and co > ci else None


# ---------- auth ----------
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def me(request):
    return Response(UserSerializer(request.user).data)


# ---------- public catalogue ----------
class HotelViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = 'slug'

    def get_serializer_class(self):
        return HotelDetailSerializer if self.action == 'retrieve' else HotelListSerializer

    def get_serializer_context(self):
        return {**super().get_serializer_context(), 'dates': _dates(self.request)}

    def get_queryset(self):
        qs = Hotel.objects.filter(is_active=True).prefetch_related('room_types')
        p = self.request.query_params
        if q := p.get('q'):
            qs = qs.filter(Q(city__icontains=q) | Q(name__icontains=q) | Q(country__icontains=q))
        if city := p.get('city'):
            qs = qs.filter(city__iexact=city)
        if stars := p.get('stars'):
            qs = qs.filter(star_rating__gte=int(stars))
        if max_price := p.get('max_price'):
            qs = qs.filter(room_types__price_per_night__lte=Decimal(max_price))
        if guests := p.get('guests'):
            qs = qs.filter(room_types__capacity__gte=int(guests))
        qs = qs.distinct()
        dates = _dates(self.request)
        if dates and self.action == 'list':
            ids = [h.id for h in qs if any(r.rooms_available(*dates) > 0 for r in h.room_types.all())]
            qs = qs.filter(id__in=ids)
        return qs


@api_view(['GET'])
def cities(request):
    rows = Hotel.objects.filter(is_active=True).values('city', 'country').annotate(hotels=Count('id')).order_by('city')
    return Response(list(rows))


# ---------- bookings ----------
def _new_reference():
    alphabet = string.ascii_uppercase + string.digits
    while True:
        ref = 'SS-' + ''.join(secrets.choice(alphabet) for _ in range(6))
        if not Booking.objects.filter(reference=ref).exists():
            return ref


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post']

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related('room_type__hotel').prefetch_related('payments')

    def perform_create(self, serializer):
        d = serializer.validated_data
        total = d['room_type'].price_per_night * (d['check_out'] - d['check_in']).days * d.get('rooms', 1)
        serializer.save(user=self.request.user, total_price=total, reference=_new_reference())


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def cancel_booking(request, pk):
    booking = get_object_or_404(Booking, pk=pk, user=request.user)
    if booking.status not in (Booking.Status.PENDING, Booking.Status.CONFIRMED):
        return Response({'detail': 'This booking cannot be cancelled.'}, status=400)
    if booking.check_in <= date.today():
        return Response({'detail': 'Bookings can only be cancelled before the check-in date.'}, status=400)
    booking.status = Booking.Status.CANCELLED
    booking.save(update_fields=['status'])
    booking.payments.filter(status=Payment.Status.SUCCEEDED).update(status=Payment.Status.REFUNDED)
    return Response(BookingSerializer(booking).data)


# ---------- payments ----------
@api_view(['GET'])
def payment_config(request):
    return Response({'mode': payments.payment_mode(), 'test_cards': list(payments.TEST_CARDS)})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def pay_booking(request, pk):
    booking = get_object_or_404(Booking, pk=pk, user=request.user)
    if booking.status != Booking.Status.PENDING:
        return Response({'detail': 'This booking is not awaiting payment.'}, status=400)
    if payments.payment_mode() == 'stripe':
        return Response({'mode': 'stripe', 'checkout_url': payments.create_checkout_session(booking)})
    d = request.data
    try:
        payment = payments.charge_test_card(booking, str(d.get('card_number', '')), int(d.get('exp_month', 0)),
                                            int(d.get('exp_year', 0)), str(d.get('cvc', '')))
    except (TypeError, ValueError):
        return Response({'detail': 'Please enter valid card details.'}, status=400)
    booking.refresh_from_db()
    # A decline is a normal business outcome, so it is reported in the body rather than as an HTTP error.
    return Response({'mode': 'test', 'payment_status': payment.status, 'detail': payment.failure_reason,
                     'booking': BookingSerializer(booking).data})


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def verify_checkout(request, pk):
    booking = get_object_or_404(Booking, pk=pk, user=request.user)
    if session_id := request.data.get('session_id'):
        if payments.payment_mode() == 'stripe':
            payments.sync_checkout_session(session_id)
    booking.refresh_from_db()
    return Response(BookingSerializer(booking).data)


@api_view(['POST'])
def stripe_webhook(request):
    try:
        kind = payments.handle_webhook(request.body, request.headers.get('Stripe-Signature', ''))
    except Exception:
        return Response({'detail': 'Invalid webhook'}, status=400)
    return Response({'received': kind})


# ---------- trip planner ----------
@api_view(['POST'])
def trip_planner(request):
    msgs = request.data.get('messages') or []
    clean = [{'role': m['role'], 'content': str(m['content'])[:4000]}
             for m in msgs if isinstance(m, dict) and m.get('role') in ('user', 'assistant') and m.get('content')]
    clean = clean[-20:]
    while clean and clean[0]['role'] != 'user':
        clean.pop(0)
    if not clean or clean[-1]['role'] != 'user':
        return Response({'detail': 'Send at least one user message.'}, status=400)
    result = plan_trip(clean)
    return Response({'reply': result['reply'], 'engine': result['engine'],
                     'hotels': HotelListSerializer(result['hotels'], many=True).data})


# ---------- admin ----------
class AdminHotelViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = HotelWriteSerializer
    queryset = Hotel.objects.all().order_by('city', 'name')


class AdminRoomTypeViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = RoomTypeSerializer

    def get_queryset(self):
        qs = RoomType.objects.all()
        if hotel := self.request.query_params.get('hotel'):
            qs = qs.filter(hotel_id=hotel)
        return qs


class AdminBookingViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = BookingSerializer
    http_method_names = ['get', 'patch']

    def get_queryset(self):
        qs = Booking.objects.select_related('room_type__hotel', 'user').prefetch_related('payments')
        p = self.request.query_params
        if s := p.get('status'):
            qs = qs.filter(status=s)
        if q := p.get('q'):
            qs = qs.filter(Q(reference__icontains=q) | Q(guest_name__icontains=q) | Q(guest_email__icontains=q)
                           | Q(room_type__hotel__name__icontains=q))
        return qs

    def partial_update(self, request, *args, **kwargs):
        booking = self.get_object()
        new_status = request.data.get('status')
        if new_status not in Booking.Status.values:
            return Response({'detail': 'Invalid status.'}, status=400)
        booking.status = new_status
        booking.save(update_fields=['status'])
        if new_status == Booking.Status.CANCELLED:
            booking.payments.filter(status=Payment.Status.SUCCEEDED).update(status=Payment.Status.REFUNDED)
        return Response(BookingSerializer(booking).data)


@api_view(['GET'])
@permission_classes([permissions.IsAdminUser])
def admin_stats(request):
    paid = Payment.objects.filter(status=Payment.Status.SUCCEEDED)
    active = Booking.objects.filter(status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED])
    today = date.today()
    in_house = active.filter(check_in__lte=today, check_out__gt=today).aggregate(n=Sum('rooms'))['n'] or 0
    total_rooms = RoomType.objects.filter(hotel__is_active=True).aggregate(n=Sum('total_rooms'))['n'] or 0
    by_month = (paid.filter(created_at__date__gte=today - timedelta(days=365)).annotate(m=TruncMonth('created_at'))
                .values('m').annotate(revenue=Sum('amount'), count=Count('id')).order_by('m'))
    by_city = (active.values(city=F('room_type__hotel__city')).annotate(bookings=Count('id'), revenue=Sum('total_price'))
               .order_by('-revenue'))
    by_status = Booking.objects.values('status').annotate(count=Count('id'))
    upcoming = Booking.objects.filter(status=Booking.Status.CONFIRMED, check_in__gte=today).count()
    recent = Booking.objects.select_related('room_type__hotel', 'user').prefetch_related('payments')[:8]
    return Response({
        'total_revenue': paid.aggregate(s=Sum('amount'))['s'] or 0,
        'total_bookings': Booking.objects.count(),
        'confirmed_bookings': active.count(),
        'upcoming_check_ins': upcoming,
        'pending_payments': Booking.objects.filter(status=Booking.Status.PENDING).count(),
        'occupancy_rate': round(100 * in_house / total_rooms, 1) if total_rooms else 0,
        'hotels': Hotel.objects.filter(is_active=True).count(),
        'customers': User.objects.filter(is_staff=False).count(),
        'revenue_by_month': [{'month': r['m'].strftime('%b %Y'), 'revenue': r['revenue'], 'count': r['count']} for r in by_month],
        'bookings_by_city': list(by_city),
        'bookings_by_status': {r['status']: r['count'] for r in by_status},
        'recent_bookings': BookingSerializer(recent, many=True).data,
    })
