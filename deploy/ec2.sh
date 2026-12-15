#!/usr/bin/env bash
# Builds DGXLearner on this computer and puts the build on the EC2 server.
#   bash deploy/ec2.sh            build, upload, switch over
#   bash deploy/ec2.sh --no-build upload the existing .next build
#   bash deploy/ec2.sh --ssh-only only let your current address in over SSH
# The server only installs the Linux runtime packages; it never compiles the app.
set -euo pipefail
cd "$(dirname "$0")/.."
HOST="${DGX_HOST:-ubuntu@13.206.157.37}"
KEY="${DGX_KEY:-$HOME/.ssh/dgxlearner-ec2.pem}"
SSH=(ssh -i "$KEY" -o IdentitiesOnly=yes -o ServerAliveInterval=20)

# SSH is open only to one address: yours. Home connections change address, so update the rule if needed.
SG="${DGX_SG:-sg-095599a302e276d8a}"
export AWS_PAGER=""
MYIP="$(curl -fsS https://checkip.amazonaws.com | tr -d '\r\n')/32"
read -r RULE CIDR < <(aws ec2 describe-security-group-rules --filters "Name=group-id,Values=$SG" \
  --query "SecurityGroupRules[?FromPort==\`22\` && !IsEgress]|[0].[SecurityGroupRuleId,CidrIpv4]" --output text | tr -d '\r')
if [ "$CIDR" != "$MYIP" ]; then
  echo "Your address changed: allowing SSH from $MYIP"
  aws ec2 modify-security-group-rules --group-id "$SG" --security-group-rules \
    "SecurityGroupRuleId=$RULE,SecurityGroupRule={IpProtocol=tcp,FromPort=22,ToPort=22,CidrIpv4=$MYIP,Description=SSH admin}" >/dev/null
fi
[ "${1:-}" = "--ssh-only" ] && exit 0

if [ "${1:-}" != "--no-build" ]; then
  # NEXT_PUBLIC_* values are fixed at build time, so the live address goes in here.
  NEXT_PUBLIC_SITE_URL=https://edu.dgxai.in npx next build
fi

REL="$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)"
echo "Uploading $REL"
tar -czf - --exclude=.next/cache --exclude=.next/dev --exclude=.next/trace --exclude=.next/trace-build \
  .next public package.json package-lock.json next.config.ts |
  "${SSH[@]}" "$HOST" "sudo -u dgx mkdir -p /srv/dgxlearner/releases/$REL && sudo -u dgx tar -xzf - -C /srv/dgxlearner/releases/$REL"

"${SSH[@]}" "$HOST" "sudo bash -s $REL" <<'REMOTE'
set -euo pipefail
B=/srv/dgxlearner; NEW=$B/releases/$1; OLD=$(readlink -f $B/current 2>/dev/null || true)
cd "$NEW"
sudo -u dgx -H npm ci --omit=dev --no-audit --no-fund --loglevel=error
up() { for _ in $(seq 30); do curl -fsS -o /dev/null http://127.0.0.1:3000/courses 2>/dev/null && return 0; sleep 1; done; return 1; }
ln -sfn "$NEW" $B/current; systemctl restart dgxlearner
if up; then echo "Live: $1"
else
  echo "New version didn't start:"; journalctl -u dgxlearner -n 30 --no-pager
  if [ -n "$OLD" ] && [ -d "$OLD" ]; then ln -sfn "$OLD" $B/current; systemctl restart dgxlearner; echo "Rolled back to $(basename "$OLD")"; fi
  exit 1
fi
ls -1dt $B/releases/*/ | tail -n +4 | xargs -r rm -rf   # keep the last 3
REMOTE
