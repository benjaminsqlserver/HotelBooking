from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import views

router = DefaultRouter()
router.register('hotels', views.HotelViewSet, basename='hotel')
router.register('bookings', views.BookingViewSet, basename='booking')
router.register('admin/hotels', views.AdminHotelViewSet, basename='admin-hotel')
router.register('admin/room-types', views.AdminRoomTypeViewSet, basename='admin-roomtype')
router.register('admin/bookings', views.AdminBookingViewSet, basename='admin-booking')

urlpatterns = [
    path('auth/register/', views.RegisterView.as_view()),
    path('auth/login/', TokenObtainPairView.as_view()),
    path('auth/refresh/', TokenRefreshView.as_view()),
    path('auth/me/', views.me),
    path('cities/', views.cities),
    path('bookings/<int:pk>/cancel/', views.cancel_booking),
    path('bookings/<int:pk>/pay/', views.pay_booking),
    path('bookings/<int:pk>/verify/', views.verify_checkout),
    path('payments/config/', views.payment_config),
    path('payments/webhook/', views.stripe_webhook),
    path('planner/', views.trip_planner),
    path('admin/stats/', views.admin_stats),
    path('', include(router.urls)),
]
