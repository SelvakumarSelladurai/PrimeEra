from .provider import EmailDeliveryError, EmailProvider, get_email_provider
from .service import deliver_order_email, retry_failed_emails

__all__ = [
    "EmailDeliveryError",
    "EmailProvider",
    "deliver_order_email",
    "get_email_provider",
    "retry_failed_emails",
]
