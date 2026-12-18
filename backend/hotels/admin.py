from django.contrib import admin

from .models import Booking, Hotel, Payment, RoomType


class RoomTypeInline(admin.TabularInline):
    model = RoomType
    extra = 0


@admin.register(Hotel)
class HotelAdmin(admin.ModelAdmin):
    list_display = ['name', 'city', 'country', 'star_rating', 'is_active']
    list_filter = ['city', 'star_rating', 'is_active']
    search_fields = ['name', 'city']
    prepopulated_fields = {'slug': ['name']}
    inlines = [RoomTypeInline]


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ['reference', 'guest_name', 'room_type', 'check_in', 'check_out', 'total_price', 'status']
    list_filter = ['status']
    search_fields = ['reference', 'guest_name', 'guest_email']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['booking', 'amount', 'provider', 'status', 'created_at']
    list_filter = ['provider', 'status']
