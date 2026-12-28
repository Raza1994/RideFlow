import { useEffect, useRef, useState } from 'react'
import { Loader2, MapPin, X } from 'lucide-react'
import { useDebounce } from '../hooks/useDebounce'
import { getApiErrorMessage, locationsApi } from '../services/api'
import type { LocationSuggestion } from '../types'

interface LocationAutocompleteProps {
  label: string
  placeholder: string
  value: LocationSuggestion | null
  onSelect: (location: LocationSuggestion | null) => void
  markerColor?: 'green' | 'black'
}

export function LocationAutocomplete({
  label,
  placeholder,
  value,
  onSelect,
  markerColor = 'green',
}: LocationAutocompleteProps) {
  const [query, setQuery] = useState(value?.short_name || '')
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const skipNextFetch = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const debouncedQuery = useDebounce(query, 450)

  useEffect(() => {
    if (value) {
      skipNextFetch.current = true
      setQuery(value.short_name)
    }
  }, [value])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false
      return
    }

    const trimmed = debouncedQuery.trim()
    if (trimmed.length < 2) {
      setSuggestions([])
      setHasSearched(false)
      setSearchError(null)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setSearchError(null)

    locationsApi
      .search(trimmed)
      .then((results) => {
        if (cancelled) return
        setSuggestions(results)
        setHasSearched(true)
        setIsOpen(true)
      })
      .catch((err) => {
        if (cancelled) return
        setSuggestions([])
        setSearchError(getApiErrorMessage(err, 'Unable to search locations right now.'))
        setIsOpen(true)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedQuery])

  const handleInputChange = (nextValue: string) => {
    setQuery(nextValue)
    if (value) {
      onSelect(null)
    }
    if (nextValue.trim().length >= 2) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  const handlePick = (item: LocationSuggestion) => {
    skipNextFetch.current = true
    setQuery(item.short_name)
    setIsOpen(false)
    setSearchError(null)
    onSelect(item)
  }

  const handleClear = () => {
    skipNextFetch.current = true
    setQuery('')
    setSuggestions([])
    setHasSearched(false)
    setSearchError(null)
    setIsOpen(false)
    onSelect(null)
  }

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
        {label}
      </label>
      <div className="relative flex items-center">
        <span
          className={`pointer-events-none absolute left-3.5 h-2.5 w-2.5 ${
            markerColor === 'green' ? 'rounded-full bg-emerald-500' : 'rounded-sm bg-neutral-900'
          }`}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0 || searchError) setIsOpen(true)
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-9 pr-9 text-sm text-neutral-900 placeholder-neutral-400 transition focus:border-neutral-900 focus:bg-white focus:outline-none"
        />
        {isLoading ? (
          <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-neutral-400" />
        ) : query ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label={`Clear ${label}`}
            className="absolute right-2.5 rounded-full p-1 text-neutral-400 transition hover:bg-neutral-200 hover:text-neutral-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg">
          {searchError ? (
            <div className="px-3 py-2.5 text-xs text-red-600">{searchError}</div>
          ) : suggestions.length > 0 ? (
            suggestions.map((item, idx) => (
              <button
                key={`${item.lat}-${item.lng}-${idx}`}
                type="button"
                onClick={() => handlePick(item)}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-neutral-100"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-neutral-900">{item.short_name}</p>
                  <p className="line-clamp-1 text-xs text-neutral-500">{item.display_name}</p>
                </div>
              </button>
            ))
          ) : hasSearched && !isLoading ? (
            <div className="px-3 py-2.5 text-xs text-neutral-500">
              No matching locations found. Try a Delhi landmark, metro station, or neighbourhood.
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
