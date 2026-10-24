#!/data/data/com.termux/files/usr/bin/bash
# تحديث الموقع: بيفك أحدث hikaya*.zip من Downloads فوق الريبو ويرفعه على GitHub
main() {
  set -e
  cd "$(dirname "$0")"
  ZIP=$(ls -t ~/storage/downloads/hikaya*.zip 2>/dev/null | head -n1)
  [ -z "$ZIP" ] && { echo "مفيش ملف hikaya*.zip في Downloads"; return 1; }
  echo "باستخدام: $ZIP"
  rm -rf /tmp/hk_up && mkdir /tmp/hk_up && unzip -oq "$ZIP" -d /tmp/hk_up
  SRC=$(find /tmp/hk_up -mindepth 1 -maxdepth 1 -type d | head -n1)
  cp -r "$SRC"/. .
  rm -rf /tmp/hk_up
  git add -A
  git commit -m "update $(date +%F-%H%M)" || echo "مفيش تغييرات"
  git push
}
main "$@"
exit
