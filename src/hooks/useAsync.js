import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Exécute une fonction asynchrone et expose ses états : loading, success, error.
 *
 * @param {() => Promise<any>} asyncFn fonction à exécuter (la plus récente est toujours utilisée)
 * @param {string} key clé de requête : la requête est relancée quand elle change
 *   (ex. `courses?category=web`), sur le modèle de SWR / TanStack Query.
 *
 * Les réponses arrivées après un démontage ou un changement de clé sont ignorées.
 */
export function useAsync(asyncFn, key = 'default') {
  const [state, setState] = useState({ status: 'loading', data: null, error: null, key })
  const fnRef = useRef(asyncFn)
  const requestId = useRef(0)

  useEffect(() => {
    fnRef.current = asyncFn
  })

  const execute = useCallback((requestKey) => {
    const id = ++requestId.current
    fnRef
      .current()
      .then((data) => {
        if (id === requestId.current) setState({ status: 'success', data, error: null, key: requestKey })
      })
      .catch((error) => {
        if (id === requestId.current) setState({ status: 'error', data: null, error, key: requestKey })
      })
  }, [])

  useEffect(() => {
    execute(key)
    return () => {
      requestId.current += 1
    }
  }, [key, execute])

  const retry = useCallback(() => {
    setState((previous) => ({ ...previous, status: 'loading', error: null }))
    execute(key)
  }, [execute, key])

  // Tant que la réponse correspond à une ancienne clé, l'état est « chargement ».
  const status = state.key === key ? state.status : 'loading'

  return {
    status,
    data: status === 'success' ? state.data : null,
    error: status === 'error' ? state.error : null,
    isLoading: status === 'loading',
    isError: status === 'error',
    isSuccess: status === 'success',
    retry,
  }
}
