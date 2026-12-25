
import {
  NextRequest,
  NextResponse,
} from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // Obtener los parámetros de la URL
    const searchParams = request.nextUrl.searchParams
    const date = searchParams.get('date')

    // Construir la URL del nuevo servicio de NASA
    let nasaUrl = 'https://science.nasa.gov/wp-json/wp/v2/apod-basic'

    if (date) {
      nasaUrl += `?date=${encodeURIComponent(date)}`
    }

    // Realizar la petición HTTP a NASA
    const response = await fetch(nasaUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    })

    // Comprobar si NASA respondió correctamente
    if (!response.ok) {
      const errorText = await response.text()

      console.error(
        'Error de NASA API:',
        response.status,
        errorText,
      )

      return NextResponse.json(
        {
          error: 'Error al consultar la API de NASA',
          status: response.status,
        },
        {
          status: response.status,
        },
      )
    }

    // Obtener los datos enviados por NASA
    const data = await response.json()

    // El nuevo servicio devuelve un arreglo
    const apod = Array.isArray(data) ? data[0] : data

    // Comprobar que exista información
    if (!apod) {
      return NextResponse.json(
        {
          error: 'No se encontró información para esa fecha.',
        },
        {
          status: 404,
        },
      )
    }

    // Convertir la explicación HTML a texto
    const explanation = (apod.explanation || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#039;|&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim()

    // Adaptar los datos al formato que utiliza el frontend
    const apodAdaptado = {
      date: apod.date,
      title: apod.title,
      explanation,
      url: apod.hdurl || apod.url,
      hdurl: apod.hdurl || undefined,
      media_type: apod.media_type,
      copyright: apod.credit || apod.copyright || undefined,
    }

    // Enviar la información al frontend
    return NextResponse.json(apodAdaptado)

  } catch (error) {
    console.error('Error en la API de NASA:', error)

    if (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError')
    ) {
      return NextResponse.json(
        {
          error: 'NASA tardó demasiado en responder.',
        },
        {
          status: 504,
        },
      )
    }

    return NextResponse.json(
      {
        error: 'No se pudo obtener la información de NASA.',
      },
      {
        status: 500,
      },
    )
  }
}
