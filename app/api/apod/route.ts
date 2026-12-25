
import {
  NextRequest,
  NextResponse,
} from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const date = searchParams.get('date')

    const baseUrl =
      'https://science.nasa.gov/wp-json/wp/v2/apod-basic'

    let nasaUrl = baseUrl

    // Consultar una fecha específica
    if (date) {
      // Validar el formato de fecha
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json(
          { error: 'La fecha no tiene un formato válido.' },
          { status: 400 },
        )
      }

      // Convertir YYYY-MM-DD a YYMMDD
      const fechaNASA = date.replace(/-/g, '').slice(2)

      nasaUrl = `${baseUrl}/${fechaNASA}`
    }

    // Consultar NASA
    const response = await fetch(nasaUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    })

    if (!response.ok) {
      const errorText = await response.text()

      console.error(
        'Error de NASA:',
        response.status,
        errorText,
      )

      return NextResponse.json(
        {
          error: 'No se encontró información para esa fecha.',
          status: response.status,
        },
        { status: response.status },
      )
    }

    const data = await response.json()

    // Cuando no se indica fecha, NASA devuelve un arreglo
    const apod = Array.isArray(data) ? data[0] : data

    if (!apod) {
      return NextResponse.json(
        { error: 'No se encontró una imagen.' },
        { status: 404 },
      )
    }

    // Comprobar que NASA devolvió la fecha solicitada
    if (date && apod.date !== date) {
      return NextResponse.json(
        {
          error: 'NASA devolvió una fecha diferente a la solicitada.',
        },
        { status: 404 },
      )
    }

    // Adaptar los datos al formato del frontend
    const apodAdaptado = {
      date: apod.date,
      title: apod.title,
      explanation: (apod.explanation || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#039;|&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim(),
      url: apod.hdurl || apod.url,
      hdurl: apod.hdurl || undefined,
      media_type: apod.media_type,
    }

    return NextResponse.json(apodAdaptado)

  } catch (error) {
    console.error('Error en la API de NASA:', error)

    if (
      error instanceof Error &&
      (error.name === 'TimeoutError' ||
        error.name === 'AbortError')
    ) {
      return NextResponse.json(
        { error: 'NASA tardó demasiado en responder.' },
        { status: 504 },
      )
    }

    return NextResponse.json(
      { error: 'No se pudo obtener la información de NASA.' },
      { status: 500 },
    )
  }
}
