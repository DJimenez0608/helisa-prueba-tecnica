import { describeError } from '../api/api-error.js'

/** Aviso de que no se pudieron cargar datos, con un botón para reintentar. */
export function LoadErrorNotice({ error, onRetry }) {
  return (
    <div className="notice notice--error" role="alert">
      <span>{describeError(error)}</span>
      <button type="button" className="button button--secondary" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  )
}
