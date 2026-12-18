"""Payment processing.

Two modes:
* ``stripe`` - when STRIPE_SECRET_KEY is set, a hosted Stripe Checkout Session is created
  and the booking is confirmed when the session is paid (verified on return and by webhook).
* ``test`` - when no key is configured, a built-in simulator behaves like Stripe test mode:
  it accepts Stripe's published test card numbers and never moves real money.
"""
from decimal import Decimal

from django.conf import settings
from django.db import transaction

from .models import Booking, Payment

# Stripe's documented test cards and the outcome the simulator gives for each.
TEST_CARDS = {
    '4242424242424242': ('succeeded', ''),
    '5555555555554444': ('succeeded', ''),
    '4000000000000002': ('failed', 'Your card was declined.'),
    '4000000000009995': ('failed', 'Your card has insufficient funds.'),
}


def payment_mode():
    return 'stripe' if settings.STRIPE_SECRET_KEY else 'test'


def _stripe_client():
    import stripe
    return stripe.StripeClient(settings.STRIPE_SECRET_KEY)


def _luhn_ok(number: str) -> bool:
    digits = [int(d) for d in number][::-1]
    total = sum(d if i % 2 == 0 else (d * 2 - 9 if d * 2 > 9 else d * 2) for i, d in enumerate(digits))
    return total % 10 == 0


@transaction.atomic
def confirm_booking(booking: Booking, payment: Payment):
    payment.status = Payment.Status.SUCCEEDED
    payment.save()
    booking.status = Booking.Status.CONFIRMED
    booking.save(update_fields=['status'])


def charge_test_card(booking: Booking, card_number: str, exp_month: int, exp_year: int, cvc: str) -> Payment:
    """Simulated card charge used when Stripe is not configured."""
    number = ''.join(ch for ch in card_number if ch.isdigit())
    payment = Payment(booking=booking, amount=booking.total_price, provider='test', card_last4=number[-4:])
    from datetime import date
    today = date.today()
    if len(number) < 13 or not _luhn_ok(number):
        status, reason = 'failed', 'Card number is invalid.'
    elif (exp_year, exp_month) < (today.year, today.month) or not 1 <= exp_month <= 12:
        status, reason = 'failed', 'Card has expired.'
    elif not cvc.isdigit() or len(cvc) not in (3, 4):
        status, reason = 'failed', 'Security code is invalid.'
    else:
        status, reason = TEST_CARDS.get(number, ('failed', 'Test mode accepts Stripe test cards only (e.g. 4242 4242 4242 4242).'))
    payment.provider_ref = f'test_{booking.reference}_{Payment.objects.filter(booking=booking).count() + 1}'
    if status == 'succeeded':
        payment.save()
        confirm_booking(booking, payment)
    else:
        payment.status = Payment.Status.FAILED
        payment.failure_reason = reason
        payment.save()
    return payment


def create_checkout_session(booking: Booking) -> str:
    """Create a Stripe Checkout Session and return its hosted URL."""
    client = _stripe_client()
    hotel = booking.room_type.hotel
    session = client.v1.checkout.sessions.create(params={
        'mode': 'payment',
        'customer_email': booking.guest_email,
        'client_reference_id': booking.reference,
        'metadata': {'booking_id': str(booking.id)},
        'line_items': [{
            'quantity': 1,
            'price_data': {
                'currency': 'usd',
                'unit_amount': int(booking.total_price * Decimal(100)),
                'product_data': {
                    'name': f'{hotel.name} - {booking.room_type.name}',
                    'description': f'{booking.check_in} to {booking.check_out}, {booking.nights} night(s)',
                },
            },
        }],
        'success_url': f'{settings.FRONTEND_URL}/bookings/{booking.id}/confirmation?session_id={{CHECKOUT_SESSION_ID}}',
        'cancel_url': f'{settings.FRONTEND_URL}/bookings/{booking.id}/pay?cancelled=1',
    })
    Payment.objects.create(booking=booking, amount=booking.total_price, provider='stripe', provider_ref=session.id)
    return session.url


def sync_checkout_session(session_id: str) -> Payment | None:
    """Look up a Checkout Session and confirm its booking when it is paid."""
    client = _stripe_client()
    session = client.v1.checkout.sessions.retrieve(session_id)
    payment = Payment.objects.select_related('booking').filter(provider='stripe', provider_ref=session.id).first()
    if payment and session.payment_status == 'paid' and payment.status != Payment.Status.SUCCEEDED:
        confirm_booking(payment.booking, payment)
    return payment


def handle_webhook(payload: bytes, signature: str):
    client = _stripe_client()
    event = client.construct_event(payload, signature, settings.STRIPE_WEBHOOK_SECRET)
    if event.type in ('checkout.session.completed', 'checkout.session.async_payment_succeeded'):
        sync_checkout_session(event.data.object['id'])
    return event.type
