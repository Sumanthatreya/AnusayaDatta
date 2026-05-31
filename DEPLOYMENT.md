# EC2 Deployment Checklist

## Files to Change Before Deploying

| # | File | What to Change |
|---|------|----------------|
| 1 | `.env` | Create from `.env.prod.example` with real credentials |
| 2 | `docker-compose.prod.yml` | Domain in `DJANGO_ALLOWED_HOSTS` (line 18) |
| 3 | `frontend/nginx.prod.conf` | Domain in `server_name` (2 places) + SSL paths (2 places) |
| 4 | `frontend/nginx.init.conf` | Domain in `server_name` (1 place) |
| 5 | `setup-ssl.sh` | `DOMAIN` and `EMAIL` variables (lines 13-16) |

---

## Quick Deployment Steps

### 1. On EC2, clone the repo:
```bash
git clone https://github.com/prao-0623/hotel-room-booking.git
cd hotel-room-booking
```

### 2. Replace domain in all files:
```bash
# Replace 'testproject.com' with your actual domain
# Example: If your domain is 'myhotel.com', run:

sed -i 's/testproject.com/myhotel.com/g' docker-compose.prod.yml
sed -i 's/testproject.com/myhotel.com/g' frontend/nginx.prod.conf
sed -i 's/testproject.com/myhotel.com/g' frontend/nginx.init.conf
sed -i 's/testproject.com/myhotel.com/g' setup-ssl.sh
sed -i 's/testproject.com/myhotel.com/g' .env.prod.example
```

### 3. Create .env file:
```bash
cp .env.prod.example .env
nano .env  # Edit with your real values
```

### 4. Update setup-ssl.sh email:
```bash
nano setup-ssl.sh
# Change EMAIL="your-email@example.com" to your real email
```

### 5. Run SSL setup:
```bash
chmod +x setup-ssl.sh
./setup-ssl.sh
```

---

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `DJANGO_SECRET_KEY` | Django secret key | Generate with Python |
| `ALLOWED_HOSTS` | Domains allowed | `myhotel.com,www.myhotel.com` |
| `EMAIL_HOST_USER` | Gmail address | `hotel@gmail.com` |
| `EMAIL_HOST_PASSWORD` | Gmail App Password | `xxxx xxxx xxxx xxxx` |
| `DEFAULT_FROM_EMAIL` | Sender display | `Hotel <hotel@gmail.com>` |
| `STAFF_NOTIFICATION_EMAIL` | Booking alerts | `staff@myhotel.com` |
| `RAZORPAY_KEY_ID` | Payment key | `rzp_live_xxx` |
| `RAZORPAY_KEY_SECRET` | Payment secret | `xxx` |
| `RAZORPAY_TEST_MODE` | Test/Live mode | `False` for production |

---

## Generate Django Secret Key
```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

## Useful Commands
```bash
# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Restart services
docker-compose -f docker-compose.prod.yml restart

# Stop everything
docker-compose -f docker-compose.prod.yml down

# Rebuild and restart
docker-compose -f docker-compose.prod.yml up -d --build
```
