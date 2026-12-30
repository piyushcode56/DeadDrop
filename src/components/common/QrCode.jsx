// A QR code of a share link, made in the browser so the link is not sent anywhere
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrCode({ text }) {
  const [image, setImage] = useState('');

  useEffect(() => {
    QRCode.toDataURL(text, { width: 220, margin: 2 }).then(setImage);
  }, [text]);

  if (!image) return null;
  return (
    <figure className="qr">
      <img src={image} width="180" height="180" alt="QR code of the share link" />
      <figcaption className="muted">Scan to open the link, or <a href={image} download="deaddrop-qr.png">save the image</a></figcaption>
    </figure>
  );
}
