import { useCallback, useEffect, useState } from 'react'

/**
 * Carga un recurso de la API y lo vuelve a pedir cuando cambia `fetchResource`
 * o cuando se llama a `reload()`. Si una recarga falla, conserva los últimos
 * datos válidos junto con el error.
 *
 * `fetchResource` debe ser estable (`useCallback`), o se pedirá en cada render.
 */
export function useApiResource(fetchResource) {
  const [resource, setResource] = useState({ data: null, error: null, isLoading: true })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let isLatestRequest = true
    fetchResource().then(
      (data) => {
        if (isLatestRequest) {
          setResource({ data, error: null, isLoading: false })
        }
      },
      (error) => {
        if (isLatestRequest) {
          setResource((current) => ({ data: current.data, error, isLoading: false }))
        }
      },
    )
    return () => {
      isLatestRequest = false
    }
  }, [fetchResource, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return { ...resource, reload }
}
