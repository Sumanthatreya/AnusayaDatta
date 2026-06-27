"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path
from .views import (
    # Health check
    HealthCheckView,
    # Template views
    dashboard_view,
    available_rooms_page,
    booked_rooms_page,
    rooms_summary_page,
    book_room_page,
    # API views
    AvailableRoomsView,
    BookedRoomsView,
    RoomAvailabilityCheckView,
    RoomsSummaryView,
    RoomAvailabilitySummaryView,
    AutoAssignBookingView,
    # Auth views
    LoginView,
    LogoutView,
    CheckAuthView,
    AdminDashboardView,
    ContactMessageView,
    UpdateRoomPriceView,
    CompletePastBookingsView,
)
from .payments import (
    CreateBookingOrderView,
    VerifyPaymentView,
    PaymentFailedView,
)

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # Template pages need to be deleted
    path('', dashboard_view, name='dashboard'),
    path('rooms/available/', available_rooms_page, name='available-rooms-page'),
    path('rooms/booked/', booked_rooms_page, name='booked-rooms-page'),
    path('rooms/summary/', rooms_summary_page, name='rooms-summary'),
    path('rooms/<int:room_id>/book/', book_room_page, name='book-room'),
    
    # API endpoints
    path('api/rooms/available/', AvailableRoomsView.as_view(), name='available-rooms'),
    path('api/rooms/booked/', BookedRoomsView.as_view(), name='booked-rooms'),
    path('api/rooms/<int:room_id>/check-availability/', RoomAvailabilityCheckView.as_view(), name='room-availability-check'),
    path('api/rooms/summary/', RoomsSummaryView.as_view(), name='rooms-summary-api'),
    path('api/rooms/availability/', RoomAvailabilitySummaryView.as_view(), name='room-availability'),
    path('api/booking/auto-assign/', AutoAssignBookingView.as_view(), name='auto-assign-booking'),
    
    # Auth endpoints
    path('api/auth/login/', LoginView.as_view(), name='login'),
    path('api/auth/logout/', LogoutView.as_view(), name='logout'),
    path('api/auth/check/', CheckAuthView.as_view(), name='check-auth'),
    
    # Admin endpoints
    path('api/admin/dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('api/admin/update-price/', UpdateRoomPriceView.as_view(), name='update-price'),
    path('api/admin/complete-past-bookings/', CompletePastBookingsView.as_view(), name='complete-past-bookings'),
    
    # Payment endpoints
    path('api/payment/create-order/', CreateBookingOrderView.as_view(), name='create-order'),
    path('api/payment/verify/', VerifyPaymentView.as_view(), name='verify-payment'),
    path('api/payment/failed/', PaymentFailedView.as_view(), name='payment-failed'),
    
    # Contact endpoint
    path('api/contact/', ContactMessageView.as_view(), name='contact-message'),
    
    # Health check
    path('api/health/', HealthCheckView.as_view(), name='health-check'),
]
