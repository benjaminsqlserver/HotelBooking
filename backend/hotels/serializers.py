from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Booking, Hotel, Payment, RoomType

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'is_staff']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['username', 'email', 'first_name', 'last_name', 'password']

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class RoomTypeSerializer(serializers.ModelSerializer):
    rooms_available = serializers.SerializerMethodField()

    class Meta:
        model = RoomType
        fields = ['id', 'hotel', 'name', 'description', 'price_per_night', 'capacity',
                  'total_rooms', 'image_url', 'rooms_available']
        extra_kwargs = {'hotel': {'required': False}}

    def get_rooms_available(self, obj):
        dates = self.context.get('dates')
        if not dates:
            return None
        return obj.rooms_available(*dates)


class HotelListSerializer(serializers.ModelSerializer):
    min_price = serializers.SerializerMethodField()

    class Meta:
        model = Hotel
        fields = ['id', 'name', 'slug', 'city', 'country', 'address', 'latitude', 'longitude',
                  'star_rating', 'guest_rating', 'image_url', 'amenities', 'min_price', 'is_active']

    def get_min_price(self, obj):
        prices = [r.price_per_night for r in obj.room_types.all()]
        return min(prices) if prices else None


class HotelDetailSerializer(HotelListSerializer):
    room_types = RoomTypeSerializer(many=True, read_only=True)

    class Meta(HotelListSerializer.Meta):
        fields = HotelListSerializer.Meta.fields + ['description', 'room_types']


class HotelWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hotel
        fields = ['id', 'name', 'slug', 'city', 'country', 'address', 'description', 'latitude',
                  'longitude', 'star_rating', 'guest_rating', 'image_url', 'amenities', 'is_active']


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'amount', 'currency', 'provider', 'status', 'card_last4', 'failure_reason', 'created_at']


class BookingSerializer(serializers.ModelSerializer):
    hotel = serializers.SerializerMethodField()
    room_name = serializers.CharField(source='room_type.name', read_only=True)
    nights = serializers.IntegerField(read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Booking
        fields = ['id', 'reference', 'room_type', 'room_name', 'hotel', 'check_in', 'check_out', 'nights',
                  'guests', 'rooms', 'guest_name', 'guest_email', 'special_requests', 'total_price',
                  'status', 'payments', 'username', 'created_at']
        read_only_fields = ['reference', 'total_price', 'status', 'created_at']

    def get_hotel(self, obj):
        h = obj.room_type.hotel
        return {'id': h.id, 'name': h.name, 'slug': h.slug, 'city': h.city, 'country': h.country,
                'image_url': h.image_url, 'address': h.address}

    def validate(self, attrs):
        check_in, check_out = attrs['check_in'], attrs['check_out']
        room_type = attrs['room_type']
        rooms = attrs.get('rooms', 1)
        guests = attrs.get('guests', 1)
        from datetime import date
        if check_in < date.today():
            raise serializers.ValidationError({'check_in': 'Check-in cannot be in the past.'})
        if check_out <= check_in:
            raise serializers.ValidationError({'check_out': 'Check-out must be after check-in.'})
        if (check_out - check_in).days > 30:
            raise serializers.ValidationError({'check_out': 'Stays are limited to 30 nights.'})
        if guests > room_type.capacity * rooms:
            raise serializers.ValidationError(
                {'guests': f'{rooms} x {room_type.name} sleeps at most {room_type.capacity * rooms} guests.'})
        if room_type.rooms_available(check_in, check_out) < rooms:
            raise serializers.ValidationError({'room_type': 'Not enough rooms available for these dates.'})
        return attrs
