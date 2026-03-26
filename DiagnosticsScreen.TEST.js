import React, { useMemo, useState } from 'react'
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'

async function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...(options || {}), signal: ctrl.signal })
    const text = await res.text()
    return { ok: res.ok, status: res.status, text }
  } finally {
    clearTimeout(t)
  }
}

function safeStringify(v) {
  try {
    return JSON.stringify(v, null, 2)
  } catch {
    return String(v)
  }
}

export default function DiagnosticsScreen({ route }) {
  const baseUrl = route?.params?.baseUrl || ''

  const healthUrl = useMemo(() => {
    if (!baseUrl) return ''
    // baseUrl: http://host:8080/api/academy  ->  /api/platform/health
    return baseUrl.endsWith('/api/academy')
      ? baseUrl.replace('/api/academy', '/api/platform/health')
      : baseUrl.replace(/\/api\/academy\/?$/, '/api/platform/health')
  }, [baseUrl])

  const metroUrls = useMemo(
    () => [
      'http://10.0.2.2:8081/status',
      'http://127.0.0.1:8081/status',
      'http://10.0.2.2:8082/status',
      'http://127.0.0.1:8082/status',
    ],
    []
  )

  const apiParentHomeUrl = useMemo(() => {
    if (!baseUrl) return ''
    return baseUrl + '/parent/home'
  }, [baseUrl])

  const [running, setRunning] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const run = async () => {
    setRunning(true)
    setError(null)
    setResults(null)

    const timeoutMs = 6000
    const r = { baseUrl, healthUrl, apiParentHomeUrl, metro: {}, api: {} }

    try {
      // 1) Metro 접근성 확인
      for (const u of metroUrls) {
        try {
          const res = await fetchWithTimeout(u, { method: 'GET' }, timeoutMs)
          r.metro[u] = { ok: res.ok, status: res.status, bodyPrefix: res.text?.slice?.(0, 300) }
        } catch (e) {
          r.metro[u] = { ok: false, error: e?.name ? `${e.name}` : String(e) }
        }
      }

      // 2) 백엔드 헬스
      if (healthUrl) {
        try {
          const res = await fetchWithTimeout(healthUrl, { method: 'GET' }, timeoutMs)
          r.api.health = { ok: res.ok, status: res.status, bodyPrefix: res.text?.slice?.(0, 500) }
        } catch (e) {
          r.api.health = { ok: false, error: e?.name ? `${e.name}` : String(e) }
        }
      } else {
        r.api.health = { ok: false, error: 'healthUrl 생성 실패' }
      }

      // 3) 인증 없이 parent/home 호출 (401/403/200 등 상태 확인용)
      if (apiParentHomeUrl) {
        try {
          const res = await fetchWithTimeout(apiParentHomeUrl, { method: 'GET' }, timeoutMs)
          r.api.parentHome = { ok: res.ok, status: res.status, bodyPrefix: res.text?.slice?.(0, 700) }
        } catch (e) {
          r.api.parentHome = { ok: false, error: e?.name ? `${e.name}` : String(e) }
        }
      }

      setResults(r)
    } catch (e) {
      setError(e?.message ? e.message : String(e))
    } finally {
      setRunning(false)
    }
  }

  // 화면 진입 시 자동 실행
  React.useEffect(() => {
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: '#1E1B4B', marginBottom: 6 }}>
          진단(네트워크) TEST 화면
        </Text>
        <Text style={{ fontSize: 12, color: '#6B6990', marginBottom: 12 }}>
          아래 값이 `연결 실패/timeout/401/403`인지 확인해 원인을 좁힙니다.
        </Text>

        <TouchableOpacity
          onPress={run}
          disabled={running}
          style={{
            backgroundColor: '#6C63FF',
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 14,
            alignItems: 'center',
            opacity: running ? 0.7 : 1,
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '800' }}>
            {running ? '진단 실행 중...' : '다시 실행'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {error ? (
          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: '#F04438', fontWeight: '800', marginBottom: 6 }}>오류</Text>
            <Text selectable style={{ fontFamily: 'monospace' }}>
              {String(error)}
            </Text>
          </View>
        ) : null}

        {running && !results ? <ActivityIndicator size="large" color="#6C63FF" /> : null}

        {results ? (
          <View>
            <Text style={{ fontSize: 12, color: '#6B6990', marginBottom: 8 }}>
              결과
            </Text>
            <Text selectable style={{ fontFamily: 'monospace', fontSize: 12, color: '#111' }}>
              {safeStringify(results)}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

