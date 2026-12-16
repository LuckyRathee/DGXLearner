#!/usr/bin/env bash
# Saves the live Razorpay keys on the EC2 server and restarts the site.
#   bash deploy/razorpay.sh
# You type the keys here. They go to Razorpay (to check them) and to the server, and are not saved on this computer.
set -euo pipefail
cd "$(dirname "$0")/.."
HOST="${DGX_HOST:-ubuntu@13.206.157.37}"
KEY="${DGX_KEY:-$HOME/.ssh/dgxlearner-ec2.pem}"
SSH=(ssh -i "$KEY" -o IdentitiesOnly=yes -o ConnectTimeout=15)

read -rp "Live Key ID (starts with rzp_live_): " ID; ID="${ID//[[:space:]]/}"
case "$ID" in
  rzp_live_*) ;;
  rzp_test_*) echo "That's a test key. On the live site anyone could get a course with a test card. Put test keys in .env.local instead."; exit 1 ;;
  *) echo "A live Key ID starts with rzp_live_. Nothing was changed."; exit 1 ;;
esac
read -rsp "Key Secret (hidden while you paste): " SECRET; echo; SECRET="${SECRET//[[:space:]]/}"
[[ "$ID$SECRET" =~ ^[A-Za-z0-9_-]+$ && -n "$SECRET" ]] || { echo "That doesn't look right. Nothing was changed."; exit 1; }

echo "Checking the keys with Razorpay..."
CODE="$(printf 'user = "%s:%s"\n' "$ID" "$SECRET" |
  curl -sS -o /dev/null -w '%{http_code}' -K - 'https://api.razorpay.com/v1/payments?count=1')"
[ "$CODE" = 200 ] || { echo "Razorpay didn't accept these keys (code $CODE). Nothing was changed."; exit 1; }

bash deploy/ec2.sh --ssh-only

HOOK=""
read -rp "Make a new webhook secret? Choose y the first time. [y/N] " YN
if [[ "$YN" =~ ^[Yy] ]]; then HOOK="$(openssl rand -hex 32)"; fi

# The values travel as input over SSH, so they never appear in a command line or log.
REMOTE='set -euo pipefail; umask 077
F=/srv/dgxlearner/shared/.env; IFS= read -r ID; IFS= read -r SECRET; IFS= read -r HOOK || true
T=$(mktemp "$F.XXXX"); SKIP="NEXT_PUBLIC_RAZORPAY_KEY_ID|RAZORPAY_KEY_ID|RAZORPAY_KEY_SECRET"; [ -z "$HOOK" ] || SKIP="$SKIP|RAZORPAY_WEBHOOK_SECRET"
{ grep -vE "^($SKIP)=" "$F" | sed -e "\$a\\"; echo "RAZORPAY_KEY_ID=$ID"; echo "RAZORPAY_KEY_SECRET=$SECRET"; [ -z "$HOOK" ] || echo "RAZORPAY_WEBHOOK_SECRET=$HOOK"; } > "$T"
chown --reference="$F" "$T"; chmod 600 "$T"; mv "$T" "$F"; systemctl restart dgxlearner
for _ in $(seq 30); do curl -fsS -o /dev/null http://127.0.0.1:3000/courses 2>/dev/null && { echo "Saved. The site is running with the new keys."; exit 0; }; sleep 1; done
echo "The keys are saved, but the site did not start. Check: journalctl -u dgxlearner"; exit 1'
printf '%s\n%s\n%s\n' "$ID" "$SECRET" "$HOOK" | "${SSH[@]}" "$HOST" "sudo bash -c $(printf '%q' "$REMOTE")"

if [ -n "$HOOK" ]; then
  if printf '%s' "$HOOK" | clip.exe 2>/dev/null; then echo "The webhook secret is on your clipboard. Paste it into Razorpay now."
  else echo "Webhook secret to paste into Razorpay: $HOOK"; fi
  echo "  Where:  Razorpay > Account & Settings > Webhooks (Live mode)"
  echo "  URL:    https://edu.dgxai.in/api/webhooks/razorpay"
  echo "  Events: payment.captured, order.paid, payment.failed, refund.processed"
fi
