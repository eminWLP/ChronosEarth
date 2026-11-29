/**
 * ChronosEarth — Güneş Pozisyonu ve Terminatör Hesaplayıcı
 * Dünyanın mevcut UTC anına göre Güneş'in dik geldiği noktayı (subsolar point)
 * ve gece/gündüz sınır koordinatlarını hesaplar.
 */

export interface SubsolarPoint {
  lat: number // Güneş dikleşmesi (declination)
  lng: number // Güneş saat açısı (hour angle)
}

/**
 * Belirli bir tarih (varsayılan: şu an) için Güneş'in dik açıyla vurduğu koordinatı hesaplar.
 */
export function getSubsolarPoint(date = new Date()): SubsolarPoint {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600

  // Yılın günü (1-365)
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1

  // Güneş deklinasyonu (yaklaşık formül: -23.44° * cos((360/365) * (N + 10)))
  const declinationRad =
    -23.44 * (Math.PI / 180) * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10))
  const lat = (declinationRad * 180) / Math.PI

  // Güneşin boylamı: UTC 12:00'de boylam 0° (Greenwich) civarındadır.
  // Her saat 15° batıya kayar.
  let lng = -15 * (utcHours - 12)
  if (lng > 180) lng -= 360
  if (lng < -180) lng += 360

  return { lat, lng }
}

/**
 * Güneş terminatörü (gece ile gündüzü ayıran sınır çemberi) üzerindeki koordinatları üretir.
 */
export function getTerminatorCoordinates(date = new Date(), numPoints = 72): Array<[number, number]> {
  const sun = getSubsolarPoint(date)
  const sunLatRad = (sun.lat * Math.PI) / 180
  const sunLngRad = (sun.lng * Math.PI) / 180

  const points: Array<[number, number]> = []

  for (let i = 0; i <= numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI

    // Güneş vektörüne dik olan çemberin küresel trigonometri formülü
    const x = Math.cos(angle)
    const y = Math.sin(angle)

    // Rotasyon matrisi
    const latRad = Math.asin(-Math.cos(sunLatRad) * y)
    const lngRad =
      sunLngRad + Math.atan2(x, -Math.sin(sunLatRad) * y)

    let lngDeg = (lngRad * 180) / Math.PI
    const latDeg = (latRad * 180) / Math.PI

    if (lngDeg > 180) lngDeg -= 360
    if (lngDeg < -180) lngDeg += 360

    points.push([latDeg, lngDeg])
  }

  return points
}
