#!/bin/bash
# Profesör — yerel sunucu başlatıcı (macOS)
cd "$(dirname "$0")" || exit 1

# .env varsa yükle (PROFESOR_PORT, PROFESOR_HOST vb.)
if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

PORT=""
for p in "${PROFESOR_PORT:-}" 5173 5174 5175 5176 5177 5178 5179 5180; do
  [ -z "$p" ] && continue
  if ! lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1; then
    PORT="$p"
    break
  fi
done

if [ -z "$PORT" ]; then
  echo "5173–5180 aralığında boş port bulunamadı."
  echo "Açık bir uygulamayı kapatıp tekrar deneyin."
  exit 1
fi

LAN_IP="$(ipconfig getifaddr en0 2>/dev/null)"
if [ -z "$LAN_IP" ]; then
  LAN_IP="$(ipconfig getifaddr en1 2>/dev/null)"
fi

clear
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  PROFESÖR — Kurumsal Hafıza ve Süreç Yöneticisi          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo
echo "  MacBook :  http://localhost:$PORT"
echo "  Yönetim :  http://localhost:$PORT/admin.html"
echo "             Şifre: admin-password.txt (ilk çalıştırmada oluşur)"
echo "             Yeni kayıtlar: Yönetim > Üyelikler > Onayla"
if [ -n "$LAN_IP" ]; then
  echo "  Telefon :  http://$LAN_IP:$PORT"
  echo
  echo "  Telefon ve MacBook aynı Wi-Fi ağında olmalı."
  echo "  Telefonda Safari/Chrome açıp yukarıdaki adrese gidin;"
  echo "  ardından 'Ana Ekrana Ekle' ile uygulama gibi kullanın."
else
  echo "  Wi-Fi IP adresi bulunamadı. Telefon erişimi için"
  echo "  Sistem Ayarları > Wi-Fi > Ayrıntılar'dan IP'yi kontrol edin."
fi
echo
echo "  Sunucuyu durdurmak için bu pencerede Ctrl+C."
echo "──────────────────────────────────────────────────────────"
echo

( sleep 0.6; open "http://localhost:$PORT" 2>/dev/null ) &
exec python3 server.py --port "$PORT" --host "${PROFESOR_HOST:-0.0.0.0}"
