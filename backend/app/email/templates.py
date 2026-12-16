import html
from dataclasses import dataclass
from datetime import datetime
from typing import Literal


@dataclass(frozen=True)
class RenderedEmail:
    subject: str
    html_body: str
    text_body: str


def _format_inr_minor(amount_minor: int) -> str:
    rupees, paise = divmod(amount_minor, 100)
    if paise == 0:
        return f"₹{rupees:,}"
    return f"₹{rupees:,}.{paise:02d}"


def render_purchase_email(
    *,
    kind: Literal["purchase_receipt", "download_reissue"],
    buyer_name: str,
    product_title: str,
    edition: str,
    format_name: str,
    amount_minor: int,
    order_id: str,
    payment_id: str | None,
    download_url: str,
    expires_at: datetime,
    max_downloads: int,
) -> RenderedEmail:
    safe_name = html.escape(buyer_name)
    safe_title = html.escape(product_title)
    safe_edition = html.escape(edition)
    safe_format = html.escape(format_name)
    safe_order_id = html.escape(order_id)
    safe_payment_id = html.escape(payment_id) if payment_id else ""
    safe_url = html.escape(download_url, quote=True)
    amount_display = _format_inr_minor(amount_minor)
    expiry_display = expires_at.strftime("%d %b %Y, %H:%M UTC")

    if kind == "download_reissue":
        subject = f"Your fresh download link for {product_title} | PrimeEra"
        heading = "Your fresh eBook download link"
        intro = (
            f"Hi {buyer_name}, here is your updated protected download link for "
            f"{product_title}. Any previous download links for this order have been deactivated."
        )
        intro_html = (
            f"Hi {safe_name}, here is your updated protected download link for "
            f"<strong>{safe_title}</strong>. Any previous download links for this order "
            "have been deactivated."
        )
    else:
        subject = f"Your PrimeEra receipt & eBook download: {product_title}"
        heading = "Thank you for your purchase"
        intro = (
            f"Hi {buyer_name}, your payment of {amount_display} is confirmed. "
            f"Download your copy of {product_title} ({edition} · {format_name}) below."
        )
        intro_html = (
            f"Hi {safe_name}, your payment of <strong>{html.escape(amount_display)}</strong> "
            f"is confirmed. Download your copy of <strong>{safe_title}</strong> "
            f"({safe_edition} · {safe_format}) below."
        )

    payment_line_text = f"Payment ID: {payment_id}\n" if payment_id else ""
    payment_row_html = (
        f"<p style='margin:4px 0 0;font-size:12px;color:#475569;'>Payment ID: {safe_payment_id}</p>"
        if safe_payment_id
        else ""
    )

    text_body = (
        f"{heading}\n\n"
        f"{intro}\n\n"
        f"Download your eBook:\n{download_url}\n\n"
        f"Order ID: {order_id}\n"
        f"{payment_line_text}"
        f"Amount: {amount_display}\n"
        f"Valid for: up to {max_downloads} downloads until {expiry_display}\n\n"
        "PrimeEra Digital Bookstore"
    )

    html_body = f"""<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#F8F7F4;color:#101B2D;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(16,27,45,0.12);border-radius:16px;padding:32px;">
      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#475569;">PrimeEra</p>
      <h1 style="margin:12px 0 0;font-size:24px;line-height:1.25;color:#101B2D;">{html.escape(heading)}</h1>
      <p style="margin:14px 0 0;font-size:15px;line-height:1.6;color:#334155;">{intro_html}</p>
      <div style="margin:24px 0;">
        <a href="{safe_url}" style="display:inline-block;background:#101B2D;color:#F8F7F4;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:8px;">
          Download {safe_format} eBook
        </a>
      </div>
      <div style="background:#F8F7F4;border:1px solid rgba(16,27,45,0.1);border-radius:12px;padding:16px;">
        <p style="margin:0;font-size:13px;font-weight:600;color:#101B2D;">{safe_title} · {html.escape(amount_display)}</p>
        <p style="margin:6px 0 0;font-size:12px;color:#475569;">Order ID: {safe_order_id}</p>
        {payment_row_html}
        <p style="margin:6px 0 0;font-size:12px;color:#475569;">Link valid for up to {max_downloads} downloads until {html.escape(expiry_display)}.</p>
      </div>
      <p style="margin:18px 0 0;font-size:12px;color:#475569;">If the button does not open, copy this URL into your browser:<br />{safe_url}</p>
    </div>
  </body>
</html>"""

    return RenderedEmail(subject=subject, html_body=html_body, text_body=text_body)
