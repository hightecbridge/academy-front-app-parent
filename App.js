// Hi Academy 학부모 앱 — App.js
// 어드민(academy-admin) 데이터 구조 완전 반영
// StyleSheet 없음 / 퍼센트 문자열 없음 / flex 비율 진행바
import 'react-native-gesture-handler'
import React, { useState, useCallback, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  Alert, Switch, TextInput, Image,
  Platform, StatusBar, useWindowDimensions,
} from 'react-native'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})
import { Ionicons } from '@expo/vector-icons'
import { NavigationContainer, useFocusEffect, createNavigationContainerRef } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { create } from 'zustand'

/** 탭 내부 화면: 상·좌·우만 (하단 여백은 탭바가 insets.bottom 으로 처리) */
const SAFE_TAB = ['top', 'left', 'right']

/* ══════════════════════════════════════════════════════
   색상 (어드민 index.css 변수 동일 값)
══════════════════════════════════════════════════════ */
const C = {
  // Core palette: primary + neutral surfaces, with semantic accents for status only.
  acc:'#5B6CFF', acc2:'#EEF0FF', acc3:'#DDE1FF',
  ok:'#0EA56B',  ok2:'#EAF9F2',
  warn:'#D18A00',warn2:'#FFF6E3',
  err:'#E14942', err2:'#FFF1F0',
  navy:'#111827',slate:'#334155',
  s2:'#64748B',  s3:'#94A3B8',
  bd:'#E2E8F0',  bg1:'#FFFFFF', bg2:'#F8FAFC', bg3:'#F1F5F9',
}

const UI = {
  radius: { sm:10, md:14, lg:18, xl:22, pill:99 },
  font: { xs:11, sm:12, md:14, lg:16, xl:20 },
  shadow: {
    card: {
      shadowColor:'#0F172A',
      shadowOffset:{width:0,height:8},
      shadowOpacity:0.08,
      shadowRadius:16,
      elevation:3,
    },
  },
}

/** iPhone 12/13 폭(390) 기준 — 작은 폰은 패딩·폰트 살짝 줄이고, 가로 스크롤 카드 폭은 화면 비율로 */
const R_BASE_W = 390
function useResponsive() {
  const { width, height } = useWindowDimensions()
  const ratio = width / R_BASE_W
  const scale = Math.min(Math.max(ratio, 0.82), 1.12)
  const pad = Math.max(12, Math.round(16 * ratio))
  const padLg = Math.max(16, Math.round(24 * ratio))
  const padHeader = Math.max(14, Math.round(18 * ratio))
  /** 홈 자녀 카드: 좁은 화면은 한 장이 거의 꽉 차게, 넓으면 최대 280 */
  const childCardWidth = Math.round(Math.min(280, Math.max(148, width * 0.82)))
  const isCompact = width < 360
  const isNarrow = width < 340
  return {
    width, height, scale, pad, padLg, padHeader, childCardWidth, isCompact, isNarrow,
  }
}
const clsCfg = (cls) =>
  cls==='A반' ? {bg:'#DBEAFE',tc:'#1D4ED8'}
 :cls==='B반' ? {bg:'#D1FAE5',tc:'#065F46'}
              : {bg:'#EDE9FE',tc:'#5B21B6'}

/** 어드민 학원정보의 logoBase64 → Image uri */
function academyLogoUri(academy) {
  const raw = academy?.logoBase64 || academy?.logo || ''
  if (!raw || typeof raw !== 'string') return null
  const v = raw.trim()
  if (!v) return null
  if (v.startsWith('data:') || v.startsWith('http://') || v.startsWith('https://')) return v
  return `data:image/png;base64,${v}`
}

const DAY = ['일','월','화','수','목','금','토']

/* ══════════════════════════════════════════════════════
   어드민 dataStore 초기 데이터 (동일하게 반영)
══════════════════════════════════════════════════════ */
const CLASSES = [
  {cid:1,name:'A반',subject:'초등 수학',teacher:'이수진',schedule:'월·수·금 오후 4시',color:'#DBEAFE',tc:'#1D4ED8'},
  {cid:2,name:'B반',subject:'중등 수학',teacher:'박준호',schedule:'화·목 오후 5시',   color:'#D1FAE5',tc:'#065F46'},
  {cid:3,name:'C반',subject:'고등 수학',teacher:'최민아',schedule:'월·수·금 오후 6시',color:'#EDE9FE',tc:'#5B21B6'},
]

// 어드민 notices 초기값
const NOTICES = [
  {id:1,title:'3월 수업료 안내',      body:'이번 달 수업료 납부 기한은 3월 10일까지입니다.',                              targets:['전체'],      date:'2024.03.01'},
  {id:2,title:'A반 모의고사 일정',    body:'3월 15일 토요일 오전 10시 모의고사가 진행됩니다.',                            targets:['A반'],       date:'2024.03.05'},
  {id:3,title:'B·C반 교재 변경 안내', body:'4월부터 새 교재로 변경됩니다.\n구매 방법은 추후 안내 예정입니다.',            targets:['B반','C반'], date:'2024.03.08'},
  {id:4,title:'4월 수업료 납부 안내', body:'4월 수업료 납부 기한은 4월 10일까지입니다.\n\n계좌: 하나은행 123-456-7890\n기한 내 미납 시 카드결제 문자가 발송됩니다.', targets:['전체'], date:'2024.04.01'},
]

// 어드민 events 초기값
const EVENTS = [
  {id:1,title:'3월 개강',       date:'2024-03-04',                       category:'수업',color:'#3B82F6',targets:['전체']},
  {id:2,title:'A반 모의고사',   date:'2024-03-15',                       category:'시험',color:'#8B5CF6',targets:['A반']},
  {id:3,title:'봄방학',         date:'2024-03-25',endDate:'2024-03-29',  category:'휴일',color:'#F59E0B',targets:['전체']},
  {id:4,title:'B·C반 교재 배포',date:'2024-03-18',                       category:'행사',color:'#10B981',targets:['B반','C반']},
  {id:5,title:'학부모 상담 주간',date:'2024-03-20',endDate:'2024-03-22', category:'상담',color:'#EF4444',targets:['전체']},
]

// 어드민 attendSheets 반영 (출석 기록)
const ATTEND_SHEETS = [
  {id:'1_2024-03-04',cid:1,date:'2024-03-04',records:[
    {sid:0,status:'출석'},{sid:4,status:'출석'},
  ]},
  {id:'1_2024-03-06',cid:1,date:'2024-03-06',records:[
    {sid:0,status:'출석'},{sid:4,status:'지각',note:'교통 지연'},
  ]},
  {id:'1_2024-03-08',cid:1,date:'2024-03-08',records:[
    {sid:0,status:'결석',note:'병결'},{sid:4,status:'출석'},
  ]},
  {id:'1_2024-03-11',cid:1,date:'2024-03-11',records:[
    {sid:0,status:'출석'},{sid:4,status:'출석'},
  ]},
  {id:'1_2024-03-13',cid:1,date:'2024-03-13',records:[
    {sid:0,status:'출석'},{sid:4,status:'출석'},
  ]},
  {id:'2_2024-03-05',cid:2,date:'2024-03-05',records:[
    {sid:1,status:'출석'},{sid:2,status:'출석'},
  ]},
  {id:'2_2024-03-07',cid:2,date:'2024-03-07',records:[
    {sid:1,status:'지각'},{sid:2,status:'출석'},
  ]},
  {id:'2_2024-03-12',cid:2,date:'2024-03-12',records:[
    {sid:1,status:'출석'},{sid:2,status:'결석',note:'병결'},
  ]},
]

// 어드민 homeworkSheets 반영
const HOMEWORK_SHEETS = [
  {id:'hw_1_2024-03-04',cid:1,date:'2024-03-04',title:'교과서 1단원 예습 (p.8~12)',records:[
    {sid:0,done:true, comment:'예습 잘 해왔음 👍'},{sid:4,done:false,comment:'미제출'},
  ]},
  {id:'hw_1_2024-03-06',cid:1,date:'2024-03-06',title:'자연수 덧셈 문제지 20문항',records:[
    {sid:0,done:true, comment:'20/20 정답!'},{sid:4,done:true,comment:''},
  ]},
  {id:'hw_1_2024-03-11',cid:1,date:'2024-03-11',title:'분수 나눗셈 연습',records:[
    {sid:0,done:true, comment:'3번 오답 있음'},{sid:4,done:false,comment:'미제출 — 보충 필요'},
  ]},
  {id:'hw_1_2024-03-13',cid:1,date:'2024-03-13',title:'교재 p.22~24 풀기',records:[
    {sid:0,done:true, comment:''},{sid:4,done:true,comment:''},
  ]},
  {id:'hw_2_2024-03-05',cid:2,date:'2024-03-05',title:'일차방정식 개념 예습',records:[
    {sid:1,done:true, comment:''},{sid:2,done:true,comment:''},
  ]},
  {id:'hw_2_2024-03-07',cid:2,date:'2024-03-07',title:'일차방정식 풀이 10문제',records:[
    {sid:1,done:false,comment:'지각 — 미완료'},{sid:2,done:true,comment:'풀이 깔끔함'},
  ]},
  {id:'hw_2_2024-03-12',cid:2,date:'2024-03-12',title:'연립방정식 연습지',records:[
    {sid:1,done:true, comment:''},{sid:2,done:false,comment:'병결 — 미완료'},
  ]},
]

// 날짜별 선생님 알림 (attendSheet 저장 날짜 기반)
const DATE_NOTES = {
  '2024-03-04':['3월 개강일입니다. 교재를 꼭 지참해주세요.'],
  '2024-03-06':['다음 수업(3/8)에 분수 나눗셈 시험이 있습니다.'],
  '2024-03-08':['결석 학생은 보충 수업 일정을 선생님께 문의하세요.'],
  '2024-03-11':['이번 주 금요일(3/15) A반 모의고사가 있습니다.'],
  '2024-03-15':['모의고사 수고하셨습니다. 다음 주 결과를 알려드릴게요.'],
  '2024-03-20':['학부모 상담 주간입니다. 신청은 담임 선생님께 문의하세요.'],
}

// 상담 내역
const CONSULTATIONS = [
  {id:1,studentName:'김민서',date:'2024-03-20',time:'14:00',status:'확정',content:'수학 성적 향상 방법 상담'},
  {id:2,studentName:'김민준',date:'2024-03-21',time:'16:00',status:'대기', content:'학습 태도 관련 상담'},
]

// 어드민 initParents pid:1 (김지원) 기준 학부모 앱 목 데이터
/* ══════════════════════════════════════════════════════
   API 설정
══════════════════════════════════════════════════════ */
// Metro(번들러)와 같은 호스트를 쓰면 Expo Go 실기기에서도 PC의 API(8080)로 연결 가능.
// Android 에뮬레이터: 10.0.2.2 = 호스트 PC
// iOS 시뮬레이터: 127.0.0.1
// 운영 빌드(EAS)만 app.json extra.apiUrl 을 쓴다. 로컬 Expo가 운영 URL을 치면
// 관리자(로컬 8080)에 넣은 시험이 학부모 앱에 안 보인다.
const ACADEMY_API_BASE_PATH = '/api/academy'
const API_FETCH_TIMEOUT_MS = 45000
const EXPO_PROJECT_ID_FALLBACK = '5d0b3384-5d0e-4976-baa0-056f5f4a98fc'

function _parseHostFromDebuggerUri(v) {
  if (!v || typeof v !== 'string') return null
  const trimmed = v.replace(/^https?:\/\//, '')
  const host = trimmed.split(':')[0]
  return host || null
}

function _isLocalApiUrl(url) {
  if (!url || typeof url !== 'string') return false
  try {
    const host = new URL(url).hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '10.0.2.2'
      || host.startsWith('192.168.') || host.startsWith('10.')
  } catch {
    return false
  }
}

function resolveApiBaseUrl() {
  const fromExtra = typeof Constants.expoConfig?.extra?.apiUrl === 'string'
    ? Constants.expoConfig.extra.apiUrl.trim()
    : ''
  const extraUrl = fromExtra.startsWith('http') ? fromExtra.replace(/\/$/, '') : ''

  if (!__DEV__) {
    if (extraUrl) return extraUrl
  } else if (extraUrl && _isLocalApiUrl(extraUrl)) {
    return extraUrl
  }

  const dbg =
    Constants.expoConfig?.hostUri
    || Constants.expoGoConfig?.debuggerHost
    || Constants.manifest2?.extra?.expoGo?.debuggerHost
    || Constants.manifest?.debuggerHost
  let host = _parseHostFromDebuggerUri(dbg)
  if (host === 'localhost' || host === '127.0.0.1') {
    host = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1'
  }
  if (host) return `http://${host}:8080${ACADEMY_API_BASE_PATH}`
  if (Platform.OS === 'android') return `http://10.0.2.2:8080${ACADEMY_API_BASE_PATH}`
  return `http://127.0.0.1:8080${ACADEMY_API_BASE_PATH}`
}

const BASE_URL = resolveApiBaseUrl()
if (__DEV__) {
  console.log('[ParentApp] API BASE_URL =', BASE_URL)
}

async function ensureAndroidPushChannel() {
  if (Platform.OS !== 'android') return
  await Notifications.setNotificationChannelAsync('default', {
    name: '기본',
    importance: Notifications.AndroidImportance.HIGH,
  })
}

/** 실기기 + 권한 + EAS projectId 가 있을 때만 Expo Push 토큰 반환 */
async function getExpoPushTokenSafe() {
  if (!Device.isDevice) {
    if (__DEV__) console.log('[ParentApp] Push: 실기기가 아니면 Expo Push 토큰을 쓰지 않습니다.')
    return null
  }
  await ensureAndroidPushChannel()
  const { status: existing } = await Notifications.getPermissionsAsync()
  let final = existing
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    final = status
  }
  if (final !== 'granted') return null
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId
    ?? Constants.easConfig?.projectId
    ?? Constants.manifest2?.extra?.eas?.projectId
    ?? Constants.manifest?.extra?.eas?.projectId
    ?? EXPO_PROJECT_ID_FALLBACK
  try {
    const res = await Notifications.getExpoPushTokenAsync({ projectId })
    return res.data ?? null
  } catch (e) {
    // Some builds may fail when projectId resolution is odd; retry once with SDK default path.
    console.warn('[ParentApp] Push token with projectId failed, retry without projectId:', e?.message || e)
    try {
      const res2 = await Notifications.getExpoPushTokenAsync()
      return res2.data ?? null
    } catch (e2) {
      console.warn('[ParentApp] Push token retry failed:', e2?.message || e2)
      return null
    }
  }
}

let _token = null

async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (_token) headers['Authorization'] = 'Bearer ' + _token
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), API_FETCH_TIMEOUT_MS)
  let res
  try {
    res = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    })
  } catch (e) {
    clearTimeout(timer)
    if (e?.name === 'AbortError') {
      throw new Error('서버 응답 시간이 초과되었습니다. PC에서 API(8080)가 켜져 있는지, Wi-Fi·주소(app.json extra.apiUrl)를 확인하세요.')
    }
    const msg = e?.message || ''
    if (msg.includes('Network request failed') || msg.includes('Failed to connect')) {
      throw new Error('네트워크에 연결할 수 없습니다. 에뮬레이터는 10.0.2.2, 실기기는 PC IP로 app.json의 expo.extra.apiUrl 을 설정하세요.')
    }
    throw e
  }
  clearTimeout(timer)

  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`서버 응답이 올바른 JSON이 아닙니다 (HTTP ${res.status}). BASE_URL=${BASE_URL}`)
  }

  // API 응답 구조: { success: bool, message: string, data: {...} }
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `HTTP ${res.status} 오류`)
  }

  // data 필드가 있으면 data 반환, 없으면 json 전체 반환
  return json.data !== undefined ? json.data : json
}

/* ══════════════════════════════════════════════════════
   Zustand 스토어
══════════════════════════════════════════════════════ */
const useStore = create((set, get) => ({
  user: null,
  students: [],
  academy: null,
  homeData: null,
  attendData: {},   // {studentId: [...records]}
  hwData: {},       // {studentId: [...records]}
  gradeData: {},    // {studentId: history}
  gradeError: null,
  consultData: [],
  loginAcademyChoices: [],
  isLoading: false,
  error: null,
  notifPush: true, notifAttend: true, notifHw: true,

  clearLoginAcademyChoices: () => set({ loginAcademyChoices: [], error: null }),

  // ── 로그인 ──
  login: async (phone, password, academyId) => {
    set({ isLoading: true, error: null })
    try {
      const body = { phone, password }
      if (academyId != null) body.academyId = academyId
      const data = await api('POST', '/parent/auth/login', body)

      // data가 null이면 명확한 에러 처리
      if (!data) throw new Error('서버 응답이 올바르지 않습니다.')

      if (data.needsAcademySelection) {
        set({
          isLoading: false,
          error: null,
          loginAcademyChoices: data.academies || [],
        })
        return 'select'
      }

      if (!data.token) throw new Error('인증 토큰을 받지 못했습니다.')

      _token = data.token
      set({
        user: { id: data.id, name: data.name, phone },
        academy: data.academy,
        loginAcademyChoices: [],
        isLoading: false,
      })
      // 로그인 후 홈 데이터 로드
      get().fetchHome()
      get().registerExpoPushToken().catch(() => {})
      if (_pendingNoticeNavigation && navigationRef.isReady()) {
        const pending = _pendingNoticeNavigation
        _pendingNoticeNavigation = null
        navigationRef.navigate('Main', {
          screen: pending.screen || 'Notice',
          params: pending.params,
        })
      }
      return true
    } catch (err) {
      set({ isLoading: false, error: err.message })
      return false
    }
  },

  // ── 회원가입 ──
  // 요청 바디: { academyId, name, phone, password }
  signup: async (academyId, name, phone, password) => {
    set({ isLoading: true, error: null })
    try {
      const data = await api('POST', '/parent/auth/signup', { academyId, name, phone, password })

      if (!data) throw new Error('서버 응답이 올바르지 않습니다.')
      if (!data.token) throw new Error('인증 토큰을 받지 못했습니다.')

      _token = data.token
      set({
        user: { id: data.id, name: data.name, phone },
        academy: data.academy,
        isLoading: false,
      })

      // 가입 후 홈 데이터 로드
      get().fetchHome()
      get().registerExpoPushToken().catch(() => {})
      return true
    } catch (err) {
      set({ isLoading: false, error: err.message })
      return false
    }
  },

  registerExpoPushToken: async () => {
    if (!get().notifPush) return
    try {
      const expoPushToken = await getExpoPushTokenSafe()
      if (!expoPushToken) {
        console.warn('[ParentApp] registerExpoPushToken: token is empty')
        return
      }
      if (__DEV__) console.log('[ParentApp] registerExpoPushToken token=', expoPushToken)
      await api('POST', '/parent/push-token', { expoPushToken })
      console.log('[ParentApp] registerExpoPushToken: success')
    } catch (e) {
      console.warn('[ParentApp] registerExpoPushToken failed:', e?.message || e)
    }
  },

  unregisterExpoPushToken: async () => {
    try {
      await api('DELETE', '/parent/push-token')
    } catch (e) {
      if (__DEV__) console.warn('[ParentApp] unregisterExpoPushToken', e?.message || e)
    }
  },

  logout: async () => {
    try {
      await get().unregisterExpoPushToken()
    } catch (_) {}
    _token = null
    set({ user: null, students: [], academy: null, homeData: null,
          attendData: {}, hwData: {}, gradeData: {}, gradeError: null, consultData: [], loginAcademyChoices: [] })
  },

  toggleNotif: async (key) => {
    const next = !get()[key]
    set({ [key]: next })
    if (key === 'notifPush') {
      if (next) await get().registerExpoPushToken()
      else await get().unregisterExpoPushToken()
    }
  },

  // ── 홈 데이터 로드 ──
  fetchHome: async () => {
    try {
      const data = await api('GET', '/parent/home')
      const students = (data.students || []).map(s => ({
        sid: s.id, name: s.name, cls: s.className || '',
        grade: s.grade, status: s.status,
        fees: {
          tuition: s.fees?.find(f => f.label === '수업료') || { label: '수업료', amount: 0, paid: false },
          book:    s.fees?.find(f => f.label === '교재비') || { label: '교재비', amount: 0, paid: false },
        },
        hwPendingCount: s.hwPendingCount || 0,
        recentGrades: s.recentGrades || [],
      }))
      set({
        students,
        academy: data.academy,
        homeData: {
          notices: data.recentNotices || [],
          classNotices: data.recentClassNotices || [],
          events: data.upcomingEvents || [],
        },
      })
    } catch (err) {
      console.log('fetchHome error:', err.message)
    }
  },

  // ── 출석 로드 ──
  fetchAttend: async (studentId) => {
    try {
      const data = await api('GET', `/parent/students/${studentId}/attend`)
      set(s => ({ attendData: { ...s.attendData, [studentId]: data || [] } }))
    } catch {}
  },

  // ── 숙제 로드 ──
  fetchHomework: async (studentId) => {
    try {
      const data = await api('GET', `/parent/students/${studentId}/homework`)
      set(s => ({ hwData: { ...s.hwData, [studentId]: data || [] } }))
    } catch {}
  },

  fetchGrades: async (studentId) => {
    try {
      const data = await api('GET', `/parent/students/${studentId}/grades`)
      set(s => ({
        gradeData: { ...s.gradeData, [studentId]: data || null },
        gradeError: null,
      }))
    } catch (err) {
      console.log('fetchGrades error:', err.message)
      set({ gradeError: err.message || '성적을 불러오지 못했습니다.' })
    }
  },

  // ── 상담 로드/신청 ──
  fetchConsult: async () => {
    try {
      const data = await api('GET', '/parent/consultations')
      set({ consultData: data || [] })
    } catch {}
  },

  requestConsult: async (studentId, date, time, content) => {
    try {
      await api('POST', '/parent/consultations', { studentId, date, time, content })
      get().fetchConsult()
      return true
    } catch { return false }
  },
}))

function parentMenuVisible(academy, key) {
  const flag = academy?.menuSettings?.[key]
  if (!flag) return true
  return flag.enabled !== false && flag.parentVisible !== false
}

function parentExamTabVisible(academy) {
  return parentMenuVisible(academy, 'examsRegular') || parentMenuVisible(academy, 'examsDaily')
}

function isRegularExamKind(kind) {
  return kind === 'ALL'
}

function parentExamItemVisible(academy, kind) {
  return isRegularExamKind(kind)
    ? parentMenuVisible(academy, 'examsRegular')
    : parentMenuVisible(academy, 'examsDaily')
}

function summarizeGradeItems(items) {
  const oldestFirst = [...(items || [])].reverse()
  let prev = null
  const stamped = oldestFirst.map(it => {
    const score = it.score
    const delta = (score != null && prev != null)
      ? Math.round((score - prev) * 10) / 10
      : null
    if (score != null) prev = score
    return { ...it, delta }
  })
  const newestFirst = stamped.slice().reverse()
  const taken = newestFirst.map(it => it.score).filter(s => s != null)
  const average = taken.length
    ? Math.round(taken.reduce((a, b) => a + b, 0) / taken.length * 10) / 10
    : null
  const latestDelta = newestFirst.find(it => it.delta != null)?.delta ?? null
  return { items: newestFirst, average, examCount: taken.length, latestDelta }
}

/* ══════════════════════════════════════════════════════
   공통 컴포넌트
══════════════════════════════════════════════════════ */
function Bdg({label, color, bg, size=11}) {
  return (
    <View style={{backgroundColor:bg, paddingHorizontal:10, paddingVertical:4, borderRadius:UI.radius.pill}}>
      <Text style={{color, fontSize:size, fontWeight:'700'}}>{label}</Text>
    </View>
  )
}

// flex 비율 진행바 (퍼센트 문자열 절대 사용 안 함)
function ProgBar({pct, color, trackColor}) {
  const p = Math.max(0, Math.min(100, pct||0))
  return (
    <View style={{flexDirection:'row', height:6, borderRadius:3, overflow:'hidden', backgroundColor:trackColor||'rgba(0,0,0,0.07)'}}>
      {p>0   && <View style={{flex:p,   backgroundColor:color,  borderRadius:3}}/>}
      {p<100 && <View style={{flex:100-p}}/>}
    </View>
  )
}

function Card({children, style}) {
  return (
    <View style={[{backgroundColor:C.bg1, borderRadius:UI.radius.md, ...UI.shadow.card}, style]}>
      {children}
    </View>
  )
}

function Divider() {
  return <View style={{height:1, backgroundColor:C.bd}}/>
}

function SectionTitle({children, style}) {
  return <Text style={[{fontSize:UI.font.md, fontWeight:'700', color:C.navy, marginBottom:10}, style]}>{children}</Text>
}

function authCardStyle(padLg) {
  return {
    backgroundColor:'#fff',
    borderRadius:UI.radius.xl,
    padding:padLg,
    ...UI.shadow.card,
  }
}

function inputStyle(extra = {}) {
  return {
    height:50,
    borderWidth:1,
    borderColor:C.bd,
    borderRadius:UI.radius.sm,
    paddingHorizontal:14,
    fontSize:UI.font.md,
    color:C.navy,
    backgroundColor:C.bg2,
    ...extra,
  }
}

function primaryButtonStyle(disabled, extra = {}) {
  return {
    height:52,
    borderRadius:UI.radius.sm,
    backgroundColor:C.acc,
    alignItems:'center',
    justifyContent:'center',
    opacity: disabled ? 0.7 : 1,
    ...extra,
  }
}

function secondaryButtonStyle(disabled, extra = {}) {
  return {
    height:48,
    borderRadius:UI.radius.sm,
    borderWidth:1,
    borderColor:C.bd,
    alignItems:'center',
    justifyContent:'center',
    opacity: disabled ? 0.7 : 1,
    ...extra,
  }
}

const navigationRef = createNavigationContainerRef()
let _pendingNoticeNavigation = null

/* ══════════════════════════════════════════════════════
   데이터 헬퍼
══════════════════════════════════════════════════════ */
// 학생의 반에 해당하는 출석 시트만
function getAttendForStu(sid, cls) {
  const clsObj = CLASSES.find(c => c.name===cls)
  if (!clsObj) return []
  return ATTEND_SHEETS
    .filter(sh => sh.cid===clsObj.cid && sh.records.some(r => r.sid===sid))
    .map(sh => ({...sh.records.find(r => r.sid===sid), date:sh.date}))
    .sort((a,b) => b.date.localeCompare(a.date))
}

// 출석일에 매칭되는 숙제 시트
function getHwForDate(date, sid, cls) {
  const clsObj = CLASSES.find(c => c.name===cls)
  if (!clsObj) return null
  const sheet = HOMEWORK_SHEETS.find(h => h.cid===clsObj.cid && h.date===date)
  if (!sheet) return null
  const rec = sheet.records.find(r => r.sid===sid)
  if (!rec) return null
  return {title:sheet.title, done:rec.done, comment:rec.comment}
}

/* ══════════════════════════════════════════════════════
   로그인 화면
══════════════════════════════════════════════════════ */
function LoginScreen({navigation}) {
  const r = useResponsive()
  const login = useStore(s => s.login)
  const isLoading = useStore(s => s.isLoading)
  const error = useStore(s => s.error)
  const loginAcademyChoices = useStore(s => s.loginAcademyChoices)
  const clearLoginAcademyChoices = useStore(s => s.clearLoginAcademyChoices)
  const [phone, setPhone]   = React.useState('')
  const [pw,    setPw]      = React.useState('')
  const selectingAcademy = loginAcademyChoices.length > 0

  const handlePhoneChange = (value) => {
    setPhone(value)
    if (selectingAcademy) clearLoginAcademyChoices()
  }

  const handlePwChange = (value) => {
    setPw(value)
    if (selectingAcademy) clearLoginAcademyChoices()
  }

  const handleLogin = async () => {
    if (!phone || !pw) return
    // 비밀번호 원문은 로그에 남기지 않고 길이만 남겨 입력 전달 여부를 추적
    console.log('[ParentApp] login submit pwLen=', pw.length)
    await login(phone, pw)
  }

  const handleSelectAcademy = async (academyId) => {
    if (!phone || !pw || academyId == null) return
    await login(phone, pw, academyId)
  }

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.navy}} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy}/>
      <ScrollView contentContainerStyle={{flexGrow:1, justifyContent:'center', padding:r.padLg}}>
        <View style={{alignItems:'center', marginBottom:36}}>
          <View style={{width:72, height:72, borderRadius:20, backgroundColor:C.acc,
            alignItems:'center', justifyContent:'center', marginBottom:16}}>
            <Text style={{fontSize:34, fontWeight:'900', color:'#fff'}}>H</Text>
          </View>
          <Text style={{fontSize:r.isNarrow ? 22 : 26, fontWeight:'800', color:'#fff'}}>Hi<Text style={{color:'#A78BFA'}}>Academy</Text></Text>
          <Text style={{fontSize:13, color:'rgba(255,255,255,0.45)', marginTop:6}}>학부모 앱</Text>
        </View>

        <View style={authCardStyle(r.padLg)}>
          <Text style={{fontSize:r.isNarrow ? 20 : 22, fontWeight:'800', color:C.navy, marginBottom:6}}>로그인</Text>
          <Text style={{fontSize:13, color:C.s2, marginBottom:24, lineHeight:20}}>
            {selectingAcademy
              ? '이 번호가 여러 학원에 등록되어 있습니다. 이용할 학원을 선택하세요. 같은 학원의 자녀는 한 번에 보입니다.'
              : '등록된 전화번호와 비밀번호로 로그인하세요.'}
          </Text>

          {/* 오류 메시지 */}
          {error && (
            <View style={{backgroundColor:C.err2, borderRadius:8, padding:10, marginBottom:14}}>
              <Text style={{fontSize:13, color:C.err}}>{error}</Text>
            </View>
          )}

          <Text style={{fontSize:12, fontWeight:'600', color:C.s2, marginBottom:6}}>전화번호</Text>
          <TextInput
            style={inputStyle({marginBottom:14})}
            placeholder="010-0000-0000" placeholderTextColor={C.s3}
            keyboardType="phone-pad" value={phone} onChangeText={handlePhoneChange}
            editable={!isLoading}
          />
          <Text style={{fontSize:12, fontWeight:'600', color:C.s2, marginBottom:6}}>비밀번호</Text>
          <TextInput
            style={inputStyle({marginBottom: selectingAcademy ? 16 : 20})}
            placeholder="비밀번호 입력" placeholderTextColor={C.s3}
            secureTextEntry value={pw} onChangeText={handlePwChange}
            editable={!isLoading}
          />

          {selectingAcademy ? (
            <View style={{marginBottom:12}}>
              {loginAcademyChoices.map((academy) => (
                <TouchableOpacity
                  key={String(academy.id)}
                  onPress={() => handleSelectAcademy(academy.id)}
                  disabled={isLoading}
                  activeOpacity={0.85}
                  style={{
                    borderWidth:1,
                    borderColor:C.bd,
                    backgroundColor:C.bg2,
                    borderRadius:UI.radius.sm,
                    paddingVertical:14,
                    paddingHorizontal:14,
                    marginBottom:8,
                    opacity: isLoading ? 0.7 : 1,
                  }}
                >
                  <Text style={{fontSize:15, fontWeight:'700', color:C.navy}}>{academy.name}</Text>
                  <Text style={{fontSize:12, color:C.s2, marginTop:4}}>
                    자녀 {academy.studentCount}명
                    {academy.address ? ` · ${academy.address}` : ''}
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                onPress={clearLoginAcademyChoices}
                disabled={isLoading}
                activeOpacity={0.85}
                style={{alignItems:'center', paddingVertical:8}}
              >
                <Text style={{fontSize:13, fontWeight:'600', color:C.s2}}>다른 번호로 로그인</Text>
              </TouchableOpacity>
            </View>
          ) : (
          <TouchableOpacity onPress={handleLogin} disabled={isLoading} activeOpacity={0.85}
            style={primaryButtonStyle(isLoading, {marginBottom:12})}>
            {isLoading
              ? <Text style={{fontSize:14, color:'#fff'}}>로그인 중...</Text>
              : <Text style={{fontSize:16, fontWeight:'700', color:'#fff'}}>로그인</Text>
            }
          </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => navigation.navigate('Signup')}
            disabled={isLoading}
            activeOpacity={0.85}
            style={secondaryButtonStyle(isLoading, {marginBottom:20})}
          >
            <Text style={{fontSize:15, fontWeight:'800', color:C.navy}}>회원가입</Text>
          </TouchableOpacity>
        </View>
        <Text style={{textAlign:'center', fontSize:11, color:'rgba(255,255,255,0.25)', marginTop:20, lineHeight:18}}>
          처음 이용하시나요? 학원 원장님께{'\n'}등록을 요청하세요.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   회원가입
══════════════════════════════════════════════════════ */
function SignupScreen({navigation}) {
  const r = useResponsive()
  const signup = useStore(s => s.signup)
  const isLoading = useStore(s => s.isLoading)
  const error = useStore(s => s.error)
  const [academyId, setAcademyId] = React.useState('')
  const [name, setName] = React.useState('')
  const [phone, setPhone] = React.useState('')
  const [pw, setPw] = React.useState('')

  const handleSignup = async () => {
    if (!academyId || !name || !phone || !pw) return
    const id = parseInt(academyId, 10)
    if (!Number.isFinite(id) || id <= 0) return
    await signup(id, name, phone, pw)
  }

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.navy}} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy}/>
      <ScrollView contentContainerStyle={{flexGrow:1, justifyContent:'center', padding:r.padLg}}>
        <View style={{alignItems:'center', marginBottom:24}}>
          <Text style={{fontSize:13, color:'rgba(255,255,255,0.45)', marginTop:6}}>학부모 회원가입</Text>
        </View>

        <View style={authCardStyle(r.padLg)}>
          <Text style={{fontSize:r.isNarrow ? 20 : 22, fontWeight:'800', color:C.navy, marginBottom:6}}>회원가입</Text>
          <Text style={{fontSize:13, color:C.s2, marginBottom:18, lineHeight:20}}>
            학원 원장님께 제공받은 학원 ID와 연락처로 가입하세요.
          </Text>

          {error && (
            <View style={{backgroundColor:C.err2, borderRadius:8, padding:10, marginBottom:14}}>
              <Text style={{fontSize:13, color:C.err}}>{error}</Text>
            </View>
          )}

          <Text style={{fontSize:12, fontWeight:'600', color:C.s2, marginBottom:6}}>학원 ID</Text>
          <TextInput
            style={inputStyle({marginBottom:14})}
            placeholder="예: 1"
            keyboardType="number-pad"
            value={academyId}
            onChangeText={setAcademyId}
          />

          <Text style={{fontSize:12, fontWeight:'600', color:C.s2, marginBottom:6}}>이름</Text>
          <TextInput
            style={inputStyle({marginBottom:14})}
            placeholder="이름 입력"
            value={name}
            onChangeText={setName}
          />

          <Text style={{fontSize:12, fontWeight:'600', color:C.s2, marginBottom:6}}>전화번호</Text>
          <TextInput
            style={inputStyle({marginBottom:14})}
            placeholder="010-0000-0000"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <Text style={{fontSize:12, fontWeight:'600', color:C.s2, marginBottom:6}}>비밀번호</Text>
          <TextInput
            style={inputStyle({marginBottom:20})}
            placeholder="비밀번호 입력"
            secureTextEntry
            value={pw}
            onChangeText={setPw}
          />

          <TouchableOpacity onPress={handleSignup} disabled={isLoading} activeOpacity={0.85}
            style={primaryButtonStyle(isLoading, {marginBottom:12})}
          >
            {isLoading
              ? <Text style={{fontSize:14, color:'#fff'}}>가입 중...</Text>
              : <Text style={{fontSize:16, fontWeight:'700', color:'#fff'}}>가입</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            disabled={isLoading}
            activeOpacity={0.85}
            style={secondaryButtonStyle(isLoading, {height:44})}
          >
            <Text style={{fontSize:14, fontWeight:'800', color:C.navy}}>로그인으로 돌아가기</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function HomeScreen({navigation}) {
  const r = useResponsive()
  const {user, students, academy, homeData, fetchHome} = useStore()

  useFocusEffect(
    useCallback(() => {
      fetchHome()
    }, [fetchHome])
  )

  const notices = homeData?.notices || []
  const classNotices = homeData?.classNotices || []
  const events  = homeData?.events  || []
  const logoUri = academyLogoUri(academy)
  const showRegularGrades = parentMenuVisible(academy, 'examsRegular')
  const showDailyGrades = parentMenuVisible(academy, 'examsDaily')
  const toHomeGradeCard = (st, g) => ({ ...g, studentId: st.sid, studentName: st.name })
  const recentByKind = (kind) => students.flatMap(st =>
    (st.recentGrades || [])
      .filter(g => parentExamItemVisible(academy, g.kind))
      .filter(g => kind == null || (isRegularExamKind(g.kind) ? kind === 'ALL' : kind === 'CLASS'))
      .slice(0, 2)
      .map(g => toHomeGradeCard(st, g))
  ).slice(0, 4)
  const homeGradeSections = showRegularGrades && showDailyGrades
    ? [
        { key: 'regular', title: '최근 정기고사/모의고사', cards: recentByKind('ALL'), empty: '등록된 정기고사/모의고사 성적이 없습니다.' },
        { key: 'daily', title: '최근 일일테스트', cards: recentByKind('CLASS'), empty: '등록된 일일테스트 성적이 없습니다.' },
      ]
    : [{ key: 'all', title: '최근 시험 결과', cards: recentByKind(null), empty: '등록된 성적이 없습니다.' }]

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy}/>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* 헤더 */}
        <View style={{backgroundColor:C.navy, paddingHorizontal:r.padHeader, paddingTop:14,
          paddingBottom:22, borderBottomLeftRadius:UI.radius.xl, borderBottomRightRadius:UI.radius.xl}}>
          <View style={{flexDirection:'row', alignItems:'center', gap:10, marginBottom:16}}>
            {logoUri ? (
              <Image
                source={{uri: logoUri}}
                style={{width:40, height:40, borderRadius:10, backgroundColor:'#fff'}}
                resizeMode="cover"
              />
            ) : (
              <View style={{width:40, height:40, borderRadius:10, backgroundColor:C.acc,
                alignItems:'center', justifyContent:'center'}}>
                <Text style={{fontSize:18, fontWeight:'900', color:'#fff'}}>H</Text>
              </View>
            )}
            <View style={{flex:1}}>
              <Text style={{fontSize:14, fontWeight:'800', color:'#fff'}}>
                {academy?.name || 'Hi Academy'}
              </Text>
              <Text style={{fontSize:11, color:'rgba(255,255,255,0.5)', marginTop:1}}>
                안녕하세요, {user?.name}님 👋
              </Text>
            </View>
            {parentMenuVisible(academy, 'notice') && (
            <TouchableOpacity onPress={() => navigation.navigate('Notice')}
              style={{width:36, height:36, borderRadius:18, backgroundColor:'rgba(255,255,255,0.12)',
                alignItems:'center', justifyContent:'center'}}
              accessibilityLabel="공지사항">
              <Ionicons name="notifications-outline" size={21} color="rgba(255,255,255,0.92)" />
            </TouchableOpacity>
            )}
          </View>

          {/* 자녀 카드 */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {students.length === 0 && (
              <View style={{paddingVertical:12}}>
                <Text style={{color:'rgba(255,255,255,0.5)', fontSize:13}}>자녀 정보를 불러오는 중...</Text>
              </View>
            )}
            {students.map(st => {
              const c = clsCfg(st.cls)
              const pending = st.hwPendingCount || 0
              return (
                <TouchableOpacity key={st.sid} activeOpacity={0.85}
                  onPress={() => {
                    if (pending > 0 && parentMenuVisible(academy, 'homework')) navigation.navigate('Homework')
                    else if (parentMenuVisible(academy, 'attend')) navigation.navigate('Attend')
                    else if (parentMenuVisible(academy, 'homework')) navigation.navigate('Homework')
                    else if (parentExamTabVisible(academy)) navigation.navigate('Grades')
                  }}
                  style={{flexDirection:'row', alignItems:'center', gap:10,
                    backgroundColor:'rgba(255,255,255,0.1)', borderWidth:1,
                    borderColor:'rgba(255,255,255,0.15)', borderRadius:UI.radius.md,
                    padding:12, marginRight:10, width:r.childCardWidth}}>
                  <View style={{width:42, height:42, borderRadius:21,
                    backgroundColor:c.bg, alignItems:'center', justifyContent:'center'}}>
                    <Text style={{fontSize:18, fontWeight:'700', color:c.tc}}>{st.name[0]}</Text>
                  </View>
                  <View style={{flex:1}}>
                    <View style={{flexDirection:'row', alignItems:'center', gap:5, marginBottom:3}}>
                      <Text style={{fontSize:14, fontWeight:'700', color:'#fff'}}>{st.name}</Text>
                      <Bdg label={st.cls} color={c.tc} bg={c.bg}/>
                    </View>
                    <Text style={{fontSize:11, color:'rgba(255,255,255,0.5)', marginBottom:5}}>
                      {st.grade}
                    </Text>
                    <View style={{flexDirection:'row', gap:5}}>
                      {pending>0 && parentMenuVisible(academy, 'homework') && <Bdg label={`숙제 ${pending}개`} color={C.err} bg={C.err2}/>}
                    </View>
                  </View>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* 빠른 메뉴 */}
        <View style={{flexDirection:'row', flexWrap:'wrap', gap:10, padding:r.pad}}>
          {[
            {label:'공지사항', ion:'megaphone-outline', screen:'Notice',  bg:C.acc2,    tc:C.acc, menuKey:'notice'},
            {label:'클래스 알림장', ion:'journal-outline', screen:'ClassNotice', bg:'#EEF4FF', tc:'#1849A9', menuKey:'classNotice'},
            {label:'출석', ion:'checkmark-done-outline', screen:'Attend', bg:C.ok2, tc:C.ok, menuKey:'attend'},
            {label:'숙제', ion:'create-outline', screen:'Homework', bg:'#F3EEFF', tc:'#7C3AED', menuKey:'homework'},
            {label:'성적', ion:'stats-chart-outline', screen:'Grades', bg:'#FFF6E3', tc:C.warn, visible: parentExamTabVisible(academy)},
            {label:'마이페이지',icon:'👤',screen:'MyPage',  bg:C.err2,   tc:C.err},
          ].filter(item => item.visible !== false && (!item.menuKey || parentMenuVisible(academy, item.menuKey))).map(item => (
            <TouchableOpacity key={item.label} activeOpacity={0.8}
              onPress={() => navigation.navigate(item.screen)}
              style={{backgroundColor:item.bg, borderRadius:UI.radius.md, padding:r.isCompact ? 12 : 16,
                alignItems:'center', gap:7, flex:1, minWidth:r.isNarrow ? '46%' : '45%'}}>
              {item.ion
                ? <Ionicons name={item.ion} size={r.isCompact ? 26 : 30} color={item.tc} />
                : <Text style={{fontSize:r.isCompact ? 24 : 28}}>{item.icon}</Text>}
              <Text style={{fontSize:r.isNarrow ? 11 : 12, fontWeight:'700', color:item.tc}}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {parentMenuVisible(academy, 'calendar') && (
        <View style={{paddingHorizontal:r.pad, paddingBottom:10}}>
          <SectionTitle>다가오는 일정</SectionTitle>
          {events.length === 0 && (
            <Text style={{fontSize:13, color:C.s3, paddingBottom:8}}>등록된 일정이 없습니다.</Text>
          )}
          {events.map(ev => {
            const d = new Date(ev.date)
            const col = ev.color || '#6C63FF'
            return (
              <Card key={ev.id} style={{flexDirection:'row', alignItems:'center', gap:10,
                padding:12, marginBottom:8, borderLeftWidth:3, borderLeftColor:col}}>
                <View style={{width:40, height:40, borderRadius:9,
                  backgroundColor:col+'22', alignItems:'center', justifyContent:'center'}}>
                  <Text style={{fontSize:14, fontWeight:'800', color:col, lineHeight:17}}>
                    {d.getDate()}
                  </Text>
                  <Text style={{fontSize:9, fontWeight:'600', color:col}}>{DAY[d.getDay()]}</Text>
                </View>
                <View style={{flex:1}}>
                  <Text style={{fontSize:13, fontWeight:'600', color:C.navy, marginBottom:5}}>
                    {ev.title}{ev.endDate ? ` ~ ${ev.endDate.slice(5)}` : ''}
                  </Text>
                  <View style={{flexDirection:'row', gap:5, flexWrap:'wrap'}}>
                    <Bdg label={ev.category} color={col} bg={col+'22'}/>
                    {(ev.targets||[]).map(t => <Bdg key={t} label={t} color={C.s2} bg={C.bg3}/>)}
                  </View>
                </View>
              </Card>
            )
          })}
        </View>
        )}

        {parentMenuVisible(academy, 'notice') && (
        <View style={{paddingHorizontal:r.pad, paddingBottom:28}}>
          <View style={{flexDirection:'row', alignItems:'center',
            justifyContent:'space-between', marginBottom:10}}>
            <SectionTitle style={{marginBottom:0}}>최근 공지사항</SectionTitle>
            <TouchableOpacity onPress={() => navigation.navigate('Notice')}>
              <Text style={{fontSize:12, color:C.acc, fontWeight:'600'}}>전체보기</Text>
            </TouchableOpacity>
          </View>
          {notices.length === 0 && (
            <Text style={{fontSize:13, color:C.s3}}>등록된 공지가 없습니다.</Text>
          )}
          {notices.slice(0,3).map(n => (
            <TouchableOpacity key={n.id} activeOpacity={0.8}
              onPress={() => navigation.navigate('Notice')}>
              <Card style={{flexDirection:'row', alignItems:'center', gap:8,
                padding:13, marginBottom:8}}>
                <View style={{flex:1}}>
                  <Text style={{fontSize:13, fontWeight:'600', color:C.navy, marginBottom:3}}
                    numberOfLines={1}>{n.title}</Text>
                  <Text style={{fontSize:10, color:C.s3}}>{n.date}</Text>
                </View>
                {(n.targets||[]).map(t => <Bdg key={t} label={t} color={C.acc} bg={C.acc2}/>)}
              </Card>
            </TouchableOpacity>
          ))}
        </View>
        )}

        {parentMenuVisible(academy, 'classNotice') && (
        <View style={{paddingHorizontal:r.pad, paddingBottom:28}}>
          <View style={{flexDirection:'row', alignItems:'center',
            justifyContent:'space-between', marginBottom:10}}>
            <SectionTitle style={{marginBottom:0}}>최근 클래스 알림장</SectionTitle>
            <TouchableOpacity onPress={() => navigation.navigate('ClassNotice')}>
              <Text style={{fontSize:12, color:C.acc, fontWeight:'600'}}>전체보기</Text>
            </TouchableOpacity>
          </View>
          {classNotices.length === 0 && (
            <Text style={{fontSize:13, color:C.s3}}>등록된 알림장이 없습니다.</Text>
          )}
          {classNotices.slice(0,3).map(n => (
            <TouchableOpacity key={n.id} activeOpacity={0.8}
              onPress={() => navigation.navigate('ClassNotice')}>
              <Card style={{flexDirection:'row', alignItems:'center', gap:8,
                padding:13, marginBottom:8}}>
                <View style={{flex:1}}>
                  <Text style={{fontSize:13, fontWeight:'600', color:C.navy, marginBottom:3}}
                    numberOfLines={1}>{n.title}</Text>
                  <Text style={{fontSize:10, color:C.s3}}>{n.date}</Text>
                </View>
                {(n.targets||[]).map(t => <Bdg key={t} label={t} color={'#1849A9'} bg={'#EEF4FF'}/>)}
              </Card>
            </TouchableOpacity>
          ))}
        </View>
        )}

        {parentExamTabVisible(academy) && homeGradeSections.map(section => (
        <View key={section.key} style={{paddingHorizontal:r.pad, paddingBottom:28}}>
          <View style={{flexDirection:'row', alignItems:'center',
            justifyContent:'space-between', marginBottom:10}}>
            <SectionTitle style={{marginBottom:0}}>{section.title}</SectionTitle>
            <TouchableOpacity onPress={() => navigation.navigate('Grades')}>
              <Text style={{fontSize:12, color:C.acc, fontWeight:'600'}}>전체보기</Text>
            </TouchableOpacity>
          </View>
          {section.cards.length === 0 && (
            <Text style={{fontSize:13, color:C.s3}}>{section.empty}</Text>
          )}
          {section.cards.map(g => {
            const up = g.delta > 0
            const down = g.delta < 0
            return (
              <TouchableOpacity key={`${section.key}-${g.studentId}-${g.examId}`} activeOpacity={0.8}
                onPress={() => navigation.navigate('Grades')}>
                <Card style={{padding:14, marginBottom:8}}>
                  <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center'}}>
                    <View style={{flex:1, paddingRight:10}}>
                      <Text style={{fontSize:13, fontWeight:'700', color:C.navy}} numberOfLines={1}>{g.title}</Text>
                      <Text style={{fontSize:11, color:C.s3, marginTop:3}}>
                        {g.studentName} · {g.date}{g.kindLabel ? ` · ${g.kindLabel}` : ''}
                      </Text>
                    </View>
                    <View style={{alignItems:'flex-end'}}>
                      <Text style={{fontSize:18, fontWeight:'800', color:C.navy}}>
                        {g.score == null ? '미응시' : g.score}
                        {g.score != null && <Text style={{fontSize:11, color:C.s3, fontWeight:'600'}}>/{g.maxScore}</Text>}
                      </Text>
                      {g.delta != null && (
                        <Text style={{fontSize:11, fontWeight:'700', color: up ? C.ok : down ? C.err : C.s2, marginTop:2}}>
                          {up ? `▲ ${g.delta}` : down ? `▼ ${Math.abs(g.delta)}` : '변동 없음'}
                        </Text>
                      )}
                    </View>
                  </View>
                  {sectionLine(g.sectionScores) ? (
                    <Text style={{fontSize:11, color:C.s2, marginTop:8, lineHeight:18}}>
                      {sectionLine(g.sectionScores)}
                    </Text>
                  ) : null}
                </Card>
              </TouchableOpacity>
            )
          })}
        </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   공지사항
══════════════════════════════════════════════════════ */
function NoticeScreen({ route }) {
  const r = useResponsive()
  const {students, homeData, fetchHome} = useStore()
  const [filter, setFilter] = useState('전체')
  const [detail, setDetail] = useState(null)
  const initialNoticeId = route?.params?.noticeId

  useFocusEffect(
    useCallback(() => {
      fetchHome()
    }, [fetchHome])
  )

  const allNotices = homeData?.notices || []
  const myClasses = [...new Set(students.map(s => s.cls))]
  const tabs = ['전체', ...myClasses]
  // '자기 반' 탭에서는 해당 반(target) 공지만 표시 (전체 공지는 제외)
  const list = filter==='전체' ? allNotices
    : allNotices.filter(n => (n.targets||[]).includes(filter))

  useEffect(() => {
    if (!initialNoticeId || detail || allNotices.length === 0) return
    const found = allNotices.find(n => String(n.id) === String(initialNoticeId))
    if (found) {
      setDetail(found)
    }
  }, [initialNoticeId, allNotices, detail])

  if (detail) return (
    <SafeAreaView style={{flex:1, backgroundColor:'#fff'}} edges={SAFE_TAB}>
      <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between',
        padding:12, paddingHorizontal:r.pad, borderBottomWidth:1, borderBottomColor:C.bd}}>
        <TouchableOpacity onPress={() => setDetail(null)}
          style={{width:36, height:36, borderRadius:18, backgroundColor:C.bg3,
            alignItems:'center', justifyContent:'center'}}>
          <Text style={{fontSize:18, color:C.navy, fontWeight:'700'}}>←</Text>
        </TouchableOpacity>
        <Text style={{fontSize:15, fontWeight:'700', color:C.navy}}>공지사항</Text>
        <View style={{width:36}}/>
      </View>
      <ScrollView>
        <View style={{flexDirection:'row', gap:6, flexWrap:'wrap', alignItems:'center',
          padding:r.pad, paddingBottom:6}}>
          {detail.targets.map(t =>
            <Bdg key={t} label={t} color={t!=='전체'?C.acc:C.s2} bg={t!=='전체'?C.acc2:C.bg3}/>
          )}
          <Text style={{marginLeft:'auto', fontSize:10, color:C.s3}}>{detail.date}</Text>
        </View>
        <Text style={{fontSize:r.isNarrow ? 18 : 20, fontWeight:'800', color:C.navy,
          padding:r.pad, paddingTop:6, paddingBottom:14, lineHeight:28}}>
          {detail.title}
        </Text>
        <View style={{height:1, backgroundColor:C.bd, marginHorizontal:r.pad, marginBottom:14}}/>
        <Text style={{fontSize:14, color:C.slate, lineHeight:24,
          paddingHorizontal:r.pad, paddingBottom:16}}>
          {detail.body}
        </Text>
        {!!(detail.files?.length || detail.imageUrl) && (
          <View style={{paddingHorizontal:r.pad, paddingBottom:40, gap:10}}>
            <Text style={{fontSize:13, fontWeight:'700', color:C.navy, marginBottom:2}}>
              첨부파일 {(detail.files?.length || (detail.imageUrl ? 1 : 0))}개
            </Text>
            {(detail.files?.length
              ? detail.files
              : [{fileName:'image', contentType:'image/*', data:detail.imageUrl}]
            ).map((f, i) => {
              const isImg = (f.contentType||'').startsWith('image/') || String(f.data||'').startsWith('data:image/')
              if (isImg && f.data) {
                return (
                  <Image
                    key={f.id ?? `${f.fileName}-${i}`}
                    source={{uri: f.data}}
                    style={{width:'100%', height:200, borderRadius:10, backgroundColor:C.bg3}}
                    resizeMode="cover"
                  />
                )
              }
              return (
                <View key={f.id ?? `${f.fileName}-${i}`}
                  style={{flexDirection:'row', alignItems:'center', gap:10, padding:12,
                    borderRadius:10, borderWidth:1, borderColor:C.bd, backgroundColor:'#fff'}}>
                  <View style={{width:36, height:36, borderRadius:8, backgroundColor:C.acc2,
                    alignItems:'center', justifyContent:'center'}}>
                    <Text style={{fontSize:10, fontWeight:'800', color:C.acc}}>FILE</Text>
                  </View>
                  <Text style={{flex:1, fontSize:13, fontWeight:'600', color:C.navy}} numberOfLines={1}>
                    {f.fileName || '첨부파일'}
                  </Text>
                </View>
              )
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{backgroundColor:C.bg1, borderBottomWidth:1, borderBottomColor:C.bd,
          maxHeight:48, flexGrow:0}}
        contentContainerStyle={{paddingHorizontal:Math.max(6, r.pad - 8)}}>
        {tabs.map(t => (
          <TouchableOpacity key={t} onPress={() => setFilter(t)}
            style={{paddingHorizontal:r.isCompact ? 10 : 14, paddingVertical:13,
              borderBottomWidth:2.5, borderBottomColor:filter===t?C.acc:'transparent'}}>
            <Text style={{fontSize:UI.font.sm, color:filter===t?C.acc:C.s2,
              fontWeight:filter===t?'700':'500'}}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ScrollView>
        <View style={{padding:Math.max(10, r.pad - 4)}}>
          {list.length===0 && (
            <View style={{alignItems:'center', paddingVertical:40}}>
              <Text style={{fontSize:36, marginBottom:8}}>📭</Text>
              <Text style={{fontSize:14, color:C.s3}}>공지사항이 없습니다.</Text>
            </View>
          )}
          {list.map(n => (
            <TouchableOpacity key={n.id} onPress={() => setDetail(n)} activeOpacity={0.85}>
              <Card style={{padding:14, marginBottom:10}}>
                <View style={{flexDirection:'row', gap:5, alignItems:'center',
                  marginBottom:8, flexWrap:'wrap'}}>
                  {n.targets.map(t =>
                    <Bdg key={t} label={t} color={t!=='전체'?C.acc:C.s2} bg={t!=='전체'?C.acc2:C.bg3}/>
                  )}
                  <Text style={{marginLeft:'auto', fontSize:10, color:C.s3}}>{n.date}</Text>
                </View>
                <Text style={{fontSize:14, fontWeight:'700', color:C.navy, marginBottom:5}}>
                  {n.title}
                </Text>
                <Text style={{fontSize:12, color:C.s2, lineHeight:18}} numberOfLines={2}>
                  {n.body.split('\n')[0]}
                </Text>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   클래스 알림장
══════════════════════════════════════════════════════ */
function ClassNoticeScreen({ route }) {
  const r = useResponsive()
  const {students, homeData, fetchHome} = useStore()
  const [filter, setFilter] = useState('전체')
  const [detail, setDetail] = useState(null)
  const initialNoticeId = route?.params?.classNoticeId

  useFocusEffect(
    useCallback(() => {
      fetchHome()
    }, [fetchHome])
  )

  const allNotices = homeData?.classNotices || []
  const myClasses = [...new Set(students.map(s => s.cls).filter(Boolean))]
  const tabs = ['전체', ...myClasses]
  const list = filter==='전체' ? allNotices
    : allNotices.filter(n => (n.targets||[]).includes(filter))

  useEffect(() => {
    if (!initialNoticeId || detail || allNotices.length === 0) return
    const found = allNotices.find(n => String(n.id) === String(initialNoticeId))
    if (found) {
      setDetail(found)
    }
  }, [initialNoticeId, allNotices, detail])

  if (detail) return (
    <SafeAreaView style={{flex:1, backgroundColor:'#fff'}} edges={SAFE_TAB}>
      <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between',
        padding:12, paddingHorizontal:r.pad, borderBottomWidth:1, borderBottomColor:C.bd}}>
        <TouchableOpacity onPress={() => setDetail(null)}
          style={{width:36, height:36, borderRadius:18, backgroundColor:C.bg3,
            alignItems:'center', justifyContent:'center'}}>
          <Text style={{fontSize:18, color:C.navy, fontWeight:'700'}}>←</Text>
        </TouchableOpacity>
        <Text style={{fontSize:15, fontWeight:'700', color:C.navy}}>클래스 알림장</Text>
        <View style={{width:36}}/>
      </View>
      <ScrollView>
        <View style={{flexDirection:'row', gap:6, flexWrap:'wrap', alignItems:'center',
          padding:r.pad, paddingBottom:6}}>
          {detail.targets.map(t =>
            <Bdg key={t} label={t} color={t!=='전체'?C.acc:C.s2} bg={t!=='전체'?C.acc2:C.bg3}/>
          )}
          <Text style={{marginLeft:'auto', fontSize:10, color:C.s3}}>{detail.date}</Text>
        </View>
        <Text style={{fontSize:r.isNarrow ? 18 : 20, fontWeight:'800', color:C.navy,
          padding:r.pad, paddingTop:6, paddingBottom:14, lineHeight:28}}>
          {detail.title}
        </Text>
        <View style={{height:1, backgroundColor:C.bd, marginHorizontal:r.pad, marginBottom:14}}/>
        <Text style={{fontSize:14, color:C.slate, lineHeight:24,
          paddingHorizontal:r.pad, paddingBottom:16}}>
          {detail.body}
        </Text>
        {!!(detail.files?.length || detail.imageUrl) && (
          <View style={{paddingHorizontal:r.pad, paddingBottom:40, gap:10}}>
            <Text style={{fontSize:13, fontWeight:'700', color:C.navy, marginBottom:2}}>
              첨부파일 {(detail.files?.length || (detail.imageUrl ? 1 : 0))}개
            </Text>
            {(detail.files?.length
              ? detail.files
              : [{fileName:'image', contentType:'image/*', data:detail.imageUrl}]
            ).map((f, i) => {
              const isImg = (f.contentType||'').startsWith('image/') || String(f.data||'').startsWith('data:image/')
              if (isImg && f.data) {
                return (
                  <Image
                    key={f.id ?? `${f.fileName}-${i}`}
                    source={{uri: f.data}}
                    style={{width:'100%', height:200, borderRadius:10, backgroundColor:C.bg3}}
                    resizeMode="cover"
                  />
                )
              }
              return (
                <View key={f.id ?? `${f.fileName}-${i}`}
                  style={{flexDirection:'row', alignItems:'center', gap:10, padding:12,
                    borderRadius:10, borderWidth:1, borderColor:C.bd, backgroundColor:'#fff'}}>
                  <View style={{width:36, height:36, borderRadius:8, backgroundColor:C.acc2,
                    alignItems:'center', justifyContent:'center'}}>
                    <Text style={{fontSize:10, fontWeight:'800', color:C.acc}}>FILE</Text>
                  </View>
                  <Text style={{flex:1, fontSize:13, fontWeight:'600', color:C.navy}} numberOfLines={1}>
                    {f.fileName || '첨부파일'}
                  </Text>
                </View>
              )
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{backgroundColor:C.bg1, borderBottomWidth:1, borderBottomColor:C.bd,
          maxHeight:48, flexGrow:0}}
        contentContainerStyle={{paddingHorizontal:Math.max(6, r.pad - 8)}}>
        {tabs.map(t => (
          <TouchableOpacity key={t} onPress={() => setFilter(t)}
            style={{paddingHorizontal:r.isCompact ? 10 : 14, paddingVertical:13,
              borderBottomWidth:2.5, borderBottomColor:filter===t?C.acc:'transparent'}}>
            <Text style={{fontSize:UI.font.sm, color:filter===t?C.acc:C.s2,
              fontWeight:filter===t?'700':'500'}}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ScrollView>
        <View style={{padding:Math.max(10, r.pad - 4)}}>
          {list.length===0 && (
            <View style={{alignItems:'center', paddingVertical:40}}>
              <Text style={{fontSize:36, marginBottom:8}}>📒</Text>
              <Text style={{fontSize:14, color:C.s3}}>클래스 알림장이 없습니다.</Text>
            </View>
          )}
          {list.map(n => (
            <TouchableOpacity key={n.id} onPress={() => setDetail(n)} activeOpacity={0.85}>
              <Card style={{padding:14, marginBottom:10}}>
                <View style={{flexDirection:'row', gap:5, alignItems:'center',
                  marginBottom:8, flexWrap:'wrap'}}>
                  {n.targets.map(t =>
                    <Bdg key={t} label={t} color={t!=='전체'?C.acc:C.s2} bg={t!=='전체'?C.acc2:C.bg3}/>
                  )}
                  {!!(n.files?.length || n.imageUrl) && (
                    <Bdg label={`첨부 ${n.files?.length || 1}`} color={C.s2} bg={C.bg3}/>
                  )}
                  <Text style={{marginLeft:'auto', fontSize:10, color:C.s3}}>{n.date}</Text>
                </View>
                <Text style={{fontSize:14, fontWeight:'700', color:C.navy, marginBottom:5}}>
                  {n.title}
                </Text>
                <Text style={{fontSize:12, color:C.s2, lineHeight:18}} numberOfLines={2}>
                  {(n.body||'').split('\n')[0]}
                </Text>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function StudentTabs({students, sid, onChange}) {
  if (students.length <= 1) return null
  return (
    <View style={{flexDirection:'row', backgroundColor:C.bg1,
      borderBottomWidth:1, borderBottomColor:C.bd}}>
      {students.map(st => (
        <TouchableOpacity key={st.sid} onPress={() => onChange(st.sid)}
          style={{flex:1, paddingVertical:12, alignItems:'center',
            borderBottomWidth:2.5,
            borderBottomColor:sid===st.sid?C.acc:'transparent'}}>
          <Text style={{fontSize:12,
            color:sid===st.sid?C.acc:C.s2,
            fontWeight:sid===st.sid?'700':'500'}}>{st.name}</Text>
        </TouchableOpacity>
      ))}
    </View>
  )
}

function StudentHero({stu, children}) {
  const r = useResponsive()
  const cc = stu ? clsCfg(stu.cls) : {bg:C.bg3, tc:C.s2}
  return (
    <View style={{backgroundColor:cc.bg, padding:r.padLg,
      borderBottomLeftRadius:20, borderBottomRightRadius:20}}>
      <View style={{flexDirection:'row', alignItems:'center', gap:12, marginBottom:children ? 14 : 0}}>
        <View style={{width:48, height:48, borderRadius:24,
          backgroundColor:'rgba(255,255,255,0.3)',
          alignItems:'center', justifyContent:'center'}}>
          <Text style={{fontSize:20, fontWeight:'800', color:cc.tc}}>{stu?.name?.[0]}</Text>
        </View>
        <View style={{flex:1}}>
          <Text style={{fontSize:17, fontWeight:'800', color:cc.tc}}>{stu?.name}</Text>
          <Text style={{fontSize:12, color:cc.tc+'BB', marginTop:1}}>
            {stu?.cls} · {stu?.grade}
          </Text>
        </View>
      </View>
      {children}
    </View>
  )
}

function AttendDayCard({rec}) {
  const [open, setOpen] = useState(false)
  const statusCfg = {
    출석:{color:C.ok,  bg:C.ok2,  icon:'✅'},
    지각:{color:C.warn,bg:C.warn2,icon:'⏰'},
    조퇴:{color:C.warn,bg:C.warn2,icon:'🚶'},
    결석:{color:C.err, bg:C.err2, icon:'❌'},
    공결:{color:C.s2,  bg:C.bg3,  icon:'📋'},
  }
  const meta = (rec.status && statusCfg[rec.status]) ? statusCfg[rec.status] : {color:C.acc, bg:C.acc2, icon:'📅'}
  const d = new Date(rec.date)
  const hasMore = !!rec.note

  return (
    <Card style={{marginBottom:10, borderLeftWidth:4, borderLeftColor:meta.color}}>
      <TouchableOpacity onPress={() => hasMore && setOpen(v=>!v)}
        activeOpacity={hasMore?0.7:1}
        style={{flexDirection:'row', alignItems:'center', gap:10, padding:12}}>
        <View style={{width:44, height:44, borderRadius:10, backgroundColor:meta.bg,
          alignItems:'center', justifyContent:'center', flexShrink:0}}>
          <Text style={{fontSize:14, fontWeight:'800', color:meta.color, lineHeight:17}}>
            {d.getDate()}
          </Text>
          <Text style={{fontSize:9, fontWeight:'600', color:meta.color}}>{DAY[d.getDay()]}</Text>
        </View>
        <View style={{flex:1, flexDirection:'row', flexWrap:'wrap', gap:5}}>
          {rec.status ? <Bdg label={`${meta.icon} ${rec.status}`} color={meta.color} bg={meta.bg}/> : null}
        </View>
        {hasMore && <Text style={{fontSize:12, color:C.s3}}>{open?'▲':'▽'}</Text>}
      </TouchableOpacity>
      {!open && rec.note && (
        <View style={{paddingHorizontal:12, paddingBottom:10}}>
          <Text style={{fontSize:11, color:C.s2}}>📌 {rec.note}</Text>
        </View>
      )}
      {open && rec.note && (
        <View style={{borderTopWidth:1, borderTopColor:'rgba(0,0,0,0.05)'}}>
          <View style={{flexDirection:'row', alignItems:'flex-start',
            gap:10, padding:12, backgroundColor:meta.bg}}>
            <Text style={{fontSize:16}}>{rec.status==='결석'?'🏥':'⚠️'}</Text>
            <View style={{flex:1}}>
              <Text style={{fontSize:10, fontWeight:'700', color:C.s3, marginBottom:3}}>
                {rec.status==='결석'?'결석 사유':'지각 사유'}
              </Text>
              <Text style={{fontSize:13, color:meta.color}}>{rec.note}</Text>
            </View>
          </View>
        </View>
      )}
    </Card>
  )
}

function HomeworkCard({item}) {
  const [open, setOpen] = useState(false)
  const done = !!item.done
  const color = done ? C.ok : C.err
  const bg = done ? C.ok2 : C.err2
  const d = new Date(item.date)
  const hasMore = !!(item.comment || item.title)

  return (
    <Card style={{marginBottom:10, borderLeftWidth:4, borderLeftColor:color}}>
      <TouchableOpacity onPress={() => hasMore && setOpen(v=>!v)}
        activeOpacity={hasMore?0.7:1}
        style={{flexDirection:'row', alignItems:'center', gap:10, padding:12}}>
        <View style={{width:44, height:44, borderRadius:10, backgroundColor:bg,
          alignItems:'center', justifyContent:'center', flexShrink:0}}>
          <Text style={{fontSize:14, fontWeight:'800', color:color, lineHeight:17}}>
            {d.getDate()}
          </Text>
          <Text style={{fontSize:9, fontWeight:'600', color:color}}>{DAY[d.getDay()]}</Text>
        </View>
        <View style={{flex:1}}>
          <Text style={{fontSize:13, fontWeight:'700', color:C.navy, marginBottom:4}} numberOfLines={1}>
            {item.title || '숙제'}
          </Text>
          <Bdg label={done?'✓ 완료':'! 미완료'} color={color} bg={bg}/>
        </View>
        {hasMore && <Text style={{fontSize:12, color:C.s3}}>{open?'▲':'▽'}</Text>}
      </TouchableOpacity>
      {open && (
        <View style={{borderTopWidth:1, borderTopColor:'rgba(0,0,0,0.05)', padding:12, backgroundColor:bg}}>
          {item.title ? (
            <Text style={{fontSize:13, color:C.navy, marginBottom:item.comment ? 8 : 0}}>{item.title}</Text>
          ) : null}
          {item.comment ? (
            <View style={{backgroundColor:'rgba(108,99,255,0.08)',
              borderRadius:9, padding:9, borderLeftWidth:3, borderLeftColor:C.acc}}>
              <Text style={{fontSize:10, fontWeight:'700', color:C.acc, marginBottom:3}}>
                선생님 코멘트
              </Text>
              <Text style={{fontSize:12, color:C.navy, lineHeight:18}}>{item.comment}</Text>
            </View>
          ) : null}
        </View>
      )}
    </Card>
  )
}

/* ══════════════════════════════════════════════════════
   출석
══════════════════════════════════════════════════════ */
function FilterChips({chips, filter, setFilter}) {
  const r = useResponsive()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}
      contentContainerStyle={{flexDirection:'row', gap:8, paddingHorizontal:r.pad, paddingBottom:8}}>
      {chips.map(chip => {
        const on = filter===chip.key
        return (
          <TouchableOpacity key={chip.key} onPress={() => setFilter(chip.key)}
            activeOpacity={0.75}
            style={{flexDirection:'row', alignItems:'center', gap:5,
              paddingHorizontal:r.isCompact ? 10 : 12, paddingVertical:7, borderRadius:99,
              backgroundColor:on?chip.ab:'#fff',
              borderWidth:1, borderColor:on?chip.ac:C.bd}}>
            <Text style={{fontSize:r.isNarrow ? 11 : 12, color:on?chip.ac:C.s2,
              fontWeight:on?'700':'500'}}>{chip.label}</Text>
            <View style={{paddingHorizontal:6, paddingVertical:2, borderRadius:99,
              backgroundColor:on?chip.ac:C.bg3}}>
              <Text style={{fontSize:10, fontWeight:'700',
                color:on?'#fff':C.s2}}>{chip.cnt}</Text>
            </View>
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

function AttendScreen() {
  const r = useResponsive()
  const {students, attendData, fetchAttend} = useStore()
  const [sid, setSid] = useState(students[0]?.sid ?? 0)
  const [filter, setFilter] = useState('all')
  const stu = students.find(s => s.sid===sid)
  const cc  = stu ? clsCfg(stu.cls) : {bg:C.bg3, tc:C.s2}

  useFocusEffect(
    useCallback(() => {
      if (sid != null) fetchAttend(sid)
    }, [sid, fetchAttend])
  )

  const recs = [...(attendData[sid] || [])]
    .map(r => ({ date: r.date, status: r.status, note: r.note }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const present = recs.filter(r=>r.status==='출석').length
  const late    = recs.filter(r=>r.status==='지각'||r.status==='조퇴').length
  const absent  = recs.filter(r=>r.status==='결석').length
  const rate    = recs.length>0 ? Math.round(present/recs.length*100) : 0
  const rateCol = rate>=80?C.ok:rate>=60?C.warn:C.err
  const filtered = recs.filter(r => {
    if (filter==='all') return true
    if (filter==='지각') return r.status==='지각' || r.status==='조퇴'
    return r.status === filter
  })
  const chips = [
    {key:'all',  label:'전체', cnt:recs.length, ac:C.acc, ab:C.acc2},
    {key:'출석', label:'출석', cnt:present,     ac:C.ok,  ab:C.ok2},
    {key:'지각', label:'지각', cnt:late,        ac:C.warn,ab:C.warn2},
    {key:'결석', label:'결석', cnt:absent,      ac:C.err, ab:C.err2},
  ]

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      <StudentTabs students={students} sid={sid} onChange={setSid}/>
      <ScrollView showsVerticalScrollIndicator={false}>
        <StudentHero stu={stu}>
          <View style={{flexDirection:'row', justifyContent:'space-around', marginBottom:12,
            flexWrap:'wrap', rowGap: r.isCompact ? 10 : 0}}>
            {[
              {l:'출석률', v:rate+'%',    c:rateCol},
              {l:'출석',   v:present+'회', c:C.ok},
              {l:'지각',   v:late+'회',    c:C.warn},
              {l:'결석',   v:absent+'회',  c:C.err},
            ].map(it => (
              <View key={it.l} style={{alignItems:'center', width:r.isCompact ? '22%' : undefined, flex: r.isCompact ? undefined : 1}}>
                <Text style={{fontSize:r.isNarrow ? 14 : 17, fontWeight:'800', color:it.c}}>{it.v}</Text>
                <Text style={{fontSize:r.isNarrow ? 9 : 10, color:cc.tc+'88', marginTop:2}}>{it.l}</Text>
              </View>
            ))}
          </View>
          <ProgBar pct={rate} color={rateCol} trackColor="rgba(0,0,0,0.1)"/>
        </StudentHero>

        <View style={{height:12}}/>
        <FilterChips chips={chips} filter={filter} setFilter={setFilter}/>
        <Text style={{fontSize:11, color:C.s3, paddingHorizontal:r.pad, paddingBottom:6}}>
          💡 사유가 있으면 카드를 탭해 확인할 수 있습니다
        </Text>
        <View style={{paddingHorizontal:r.pad, paddingBottom:32}}>
          {filtered.length===0 && (
            <View style={{alignItems:'center', paddingVertical:40}}>
              <Text style={{fontSize:36, marginBottom:10}}>📭</Text>
              <Text style={{fontSize:14, color:C.s3}}>출석 기록이 없습니다.</Text>
            </View>
          )}
          {filtered.map(item => (
            <AttendDayCard key={item.date} rec={item}/>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   숙제
══════════════════════════════════════════════════════ */
function HomeworkScreen() {
  const r = useResponsive()
  const {students, hwData, fetchHomework} = useStore()
  const [sid, setSid] = useState(students[0]?.sid ?? 0)
  const [filter, setFilter] = useState('all')
  const stu = students.find(s => s.sid===sid)

  useFocusEffect(
    useCallback(() => {
      if (sid != null) fetchHomework(sid)
    }, [sid, fetchHomework])
  )

  const recs = [...(hwData[sid] || [])]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const hwDone = recs.filter(r => r.done).length
  const missing = recs.length - hwDone
  const hwRate = recs.length>0 ? Math.round(hwDone/recs.length*100) : 0
  const hwCol  = hwRate>=80?C.ok:C.warn
  const filtered = recs.filter(r => {
    if (filter==='missing') return !r.done
    if (filter==='done') return !!r.done
    return true
  })
  const chips = [
    {key:'all',    label:'전체',   cnt:recs.length, ac:C.acc, ab:C.acc2},
    {key:'missing',label:'미완료', cnt:missing,     ac:C.err, ab:C.err2},
    {key:'done',   label:'완료',   cnt:hwDone,      ac:C.ok,  ab:C.ok2},
  ]

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      <StudentTabs students={students} sid={sid} onChange={setSid}/>
      <ScrollView showsVerticalScrollIndicator={false}>
        <StudentHero stu={stu}/>
        <Card style={{flexDirection:'row', alignItems:'center', gap:14,
          margin:r.pad, marginBottom:8, padding:r.isCompact ? 12 : 16}}>
          <View style={{flex:1}}>
            <Text style={{fontSize:14, fontWeight:'700', color:C.navy, marginBottom:3}}>
              숙제 완료 현황
            </Text>
            <Text style={{fontSize:12, color:C.s2, marginBottom:8}}>
              전체 {recs.length}개 · 완료 {hwDone}개 · 미완료 {missing}개
            </Text>
            <ProgBar pct={hwRate} color={hwCol} trackColor={C.bg3}/>
          </View>
          <View style={{width:60, height:60, borderRadius:30, backgroundColor:C.bg3,
            alignItems:'center', justifyContent:'center',
            borderWidth:2, borderColor:hwCol, flexShrink:0}}>
            <Text style={{fontSize:16, fontWeight:'800', color:hwCol}}>{hwRate}%</Text>
            <Text style={{fontSize:9, color:C.s3}}>완료율</Text>
          </View>
        </Card>
        <FilterChips chips={chips} filter={filter} setFilter={setFilter}/>
        <Text style={{fontSize:11, color:C.s3, paddingHorizontal:r.pad, paddingBottom:6}}>
          💡 카드를 탭하면 숙제 내용과 선생님 코멘트를 확인할 수 있습니다
        </Text>
        <View style={{paddingHorizontal:r.pad, paddingBottom:32}}>
          {filtered.length===0 && (
            <View style={{alignItems:'center', paddingVertical:40}}>
              <Text style={{fontSize:36, marginBottom:10}}>📝</Text>
              <Text style={{fontSize:14, color:C.s3}}>숙제 기록이 없습니다.</Text>
            </View>
          )}
          {filtered.map(item => (
            <HomeworkCard key={`${item.date}-${item.id || item.title}`} item={item}/>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   마이페이지
══════════════════════════════════════════════════════ */
function MyPageScreen() {
  const r = useResponsive()
  const {user, students, academy, logout, consultData,
    notifPush, notifAttend, notifHw,
    toggleNotif, fetchConsult, requestConsult} = useStore()
  const showConsult = parentMenuVisible(academy, 'consult')
  const showAttendNotif = parentMenuVisible(academy, 'attend')
  const showHwNotif = parentMenuVisible(academy, 'homework')

  useFocusEffect(
    useCallback(() => {
      if (parentMenuVisible(useStore.getState().academy, 'consult')) fetchConsult()
    }, [fetchConsult])
  )

  const handleConsult = () => {
    if (students.length === 0) return
    Alert.alert('상담 신청', '상담을 신청하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '신청', onPress: async () => {
        const today = new Date().toISOString().slice(0,10)
        const ok = await requestConsult(students[0].sid, today, '10:00', '상담 신청')
        Alert.alert(ok ? '신청 완료' : '오류', ok ? '상담이 신청되었습니다.' : '다시 시도해주세요.')
      }},
    ])
  }

  const academyInfo = academy || {}
  const logoUri = academyLogoUri(academyInfo)

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* 프로필 헤더 */}
        <View style={{backgroundColor:C.navy, flexDirection:'row',
          alignItems:'center', gap:14, padding:r.padLg}}>
          <View style={{width:54, height:54, borderRadius:27,
            backgroundColor:C.acc, alignItems:'center', justifyContent:'center'}}>
            <Text style={{fontSize:22, fontWeight:'800', color:'#fff'}}>{user?.name[0]}</Text>
          </View>
          <View style={{flex:1}}>
            <Text style={{fontSize:r.isNarrow ? 18 : 20, fontWeight:'800', color:'#fff', marginBottom:3}}>
              {user?.name}
            </Text>
            <Text style={{fontSize:12, color:'rgba(255,255,255,0.5)', marginBottom:4}}>
              {user?.phone}
            </Text>
            <Text style={{fontSize:12, color:'rgba(255,255,255,0.6)'}}>
              🏫 {academyInfo.name || 'Hi Academy'}
            </Text>
          </View>
        </View>

        {/* 학원 정보 */}
        <Card style={{margin:r.pad, marginBottom:0, padding:r.pad}}>
          <View style={{flexDirection:'row', alignItems:'center', gap:12, marginBottom:8}}>
            {logoUri ? (
              <Image
                source={{uri: logoUri}}
                style={{width:44, height:44, borderRadius:10, backgroundColor:C.bg3, borderWidth:1, borderColor:C.bd}}
                resizeMode="cover"
              />
            ) : (
              <View style={{width:44, height:44, borderRadius:10, backgroundColor:C.acc2,
                alignItems:'center', justifyContent:'center'}}>
                <Text style={{fontSize:18}}>🏫</Text>
              </View>
            )}
            <Text style={{flex:1, fontSize:15, fontWeight:'800', color:C.navy}}>
              {academyInfo.name || 'Hi Academy'}
            </Text>
          </View>
          {academyInfo.address && (
            <Text style={{fontSize:12, color:C.s2, marginBottom:3}}>📍 {academyInfo.address}</Text>
          )}
          {academyInfo.phone && (
            <Text style={{fontSize:12, color:C.s2, marginBottom:6}}>📞 {academyInfo.phone}</Text>
          )}
          {academyInfo.desc && (
            <Text style={{fontSize:13, color:C.slate, lineHeight:20}}>{academyInfo.desc}</Text>
          )}
        </Card>

        <View style={{padding:r.pad}}>
          {/* 자녀 정보 */}
          <SectionTitle>자녀 정보</SectionTitle>
          {students.map(st => {
            const cc = clsCfg(st.cls)
            return (
              <Card key={st.sid} style={{flexDirection:'row', alignItems:'flex-start',
                gap:12, padding:14, marginBottom:8}}>
                <View style={{width:40, height:40, borderRadius:20,
                  backgroundColor:cc.bg, alignItems:'center', justifyContent:'center'}}>
                  <Text style={{fontSize:16, fontWeight:'700', color:cc.tc}}>{st.name[0]}</Text>
                </View>
                <View style={{flex:1}}>
                  <View style={{flexDirection:'row', alignItems:'center', gap:6, marginBottom:3}}>
                    <Text style={{fontSize:14, fontWeight:'700', color:C.navy}}>{st.name}</Text>
                    {st.cls ? <Bdg label={st.cls} color={cc.tc} bg={cc.bg}/> : null}
                    {st.status ? <Bdg label={st.status} color={C.ok} bg={C.ok2}/> : null}
                  </View>
                  <Text style={{fontSize:11, color:C.s2, marginBottom:2}}>{st.grade}</Text>
                </View>
              </Card>
            )
          })}

          {showConsult && (
          <>
          <View style={{flexDirection:'row', alignItems:'center',
            justifyContent:'space-between', marginTop:8, marginBottom:10}}>
            <SectionTitle style={{marginBottom:0}}>상담 현황</SectionTitle>
            <TouchableOpacity onPress={handleConsult}
              style={{backgroundColor:C.acc, borderRadius:99,
                paddingHorizontal:14, paddingVertical:6}}>
              <Text style={{fontSize:12, fontWeight:'700', color:'#fff'}}>+ 상담 신청</Text>
            </TouchableOpacity>
          </View>
          <Card style={{marginBottom:4}}>
            {consultData.length === 0 && (
              <View style={{padding:16, alignItems:'center'}}>
                <Text style={{fontSize:13, color:C.s3}}>상담 내역이 없습니다.</Text>
              </View>
            )}
            {consultData.map((con,i) => (
              <View key={con.id} style={{flexDirection:'row', alignItems:'flex-start',
                gap:11, padding:13, borderTopWidth:i>0?1:0, borderTopColor:C.bd}}>
                <View style={{width:10, height:10, borderRadius:5,
                  backgroundColor:con.status==='확정'?C.ok:C.warn, marginTop:3}}/>
                <View style={{flex:1}}>
                  <View style={{flexDirection:'row', alignItems:'center', gap:8, marginBottom:3}}>
                    <Text style={{fontSize:13, fontWeight:'700', color:C.navy}}>
                      {con.studentName}
                    </Text>
                    <Bdg label={con.status}
                      color={con.status==='확정'?C.ok:C.warn}
                      bg={con.status==='확정'?C.ok2:C.warn2}/>
                  </View>
                  <Text style={{fontSize:11, color:C.s2}}>
                    📅 {con.date} {con.time}
                  </Text>
                  <Text style={{fontSize:11, color:C.s2, marginTop:2}}>
                    📋 {con.content}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
          </>
          )}

          {/* 알림 설정 */}
          <SectionTitle style={{marginTop:16}}>알림 설정</SectionTitle>
          <Card style={{marginBottom:4}}>
            {[
              {k:'notifPush',  v:notifPush,  label:'푸시 알림',  sub:'전체 알림 on/off'},
              showAttendNotif && {k:'notifAttend',v:notifAttend,label:'출석 알림',  sub:'출석/결석 실시간 알림'},
              showHwNotif && {k:'notifHw',    v:notifHw,    label:'숙제 알림',  sub:'숙제 미완료 알림'},
            ].filter(Boolean).map((item,i) => (
              <View key={item.k}
                style={{flexDirection:'row', alignItems:'center',
                  paddingHorizontal:16, paddingVertical:13,
                  borderTopWidth:i>0?1:0, borderTopColor:C.bd}}>
                <View style={{flex:1}}>
                  <Text style={{fontSize:14, fontWeight:'600', color:C.navy}}>{item.label}</Text>
                  <Text style={{fontSize:11, color:C.s3, marginTop:2}}>{item.sub}</Text>
                </View>
                <Switch value={item.v} onValueChange={() => toggleNotif(item.k)}
                  trackColor={{false:C.bd, true:C.acc}} thumbColor="#fff"/>
              </View>
            ))}
          </Card>

          {/* 기타 */}
          <SectionTitle style={{marginTop:16}}>기타</SectionTitle>
          <Card style={{marginBottom:4}}>
            {[
              ['이용 약관','📄'],
              ['개인정보 처리방침','🔒'],
              ['앱 버전 v1.0.0','ℹ️'],
              ['문의하기','💬'],
            ].map(([label,icon],i) => (
              <TouchableOpacity key={label} activeOpacity={0.7}
                style={{flexDirection:'row', alignItems:'center',
                  paddingHorizontal:16, paddingVertical:13,
                  borderTopWidth:i>0?1:0, borderTopColor:C.bd}}>
                <Text style={{fontSize:16, marginRight:12}}>{icon}</Text>
                <Text style={{flex:1, fontSize:14, color:C.navy}}>{label}</Text>
                <Text style={{fontSize:16, color:C.s3}}>›</Text>
              </TouchableOpacity>
            ))}
          </Card>

          <TouchableOpacity activeOpacity={0.8}
            onPress={() => Alert.alert('로그아웃','로그아웃 하시겠습니까?',[
              {text:'취소', style:'cancel'},
              {text:'로그아웃', style:'destructive', onPress:logout},
            ])}
            style={{borderWidth:1, borderColor:C.err, borderRadius:UI.radius.sm,
              paddingVertical:13, alignItems:'center', marginTop:20, marginBottom:8}}>
            <Text style={{fontSize:14, fontWeight:'600', color:C.err}}>로그아웃</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   성적
══════════════════════════════════════════════════════ */
function sectionLine(sections) {
  if (!sections || !sections.length) return null
  return sections.map(s => {
    const actual = s.score == null ? '—' : `${s.score}/${s.maxScore}`
    const pct = s.percent == null ? '' : ` (${s.percent}%)`
    return `${s.name} ${actual}${pct}`
  }).join(' · ')
}

function GradesScreen() {
  const r = useResponsive()
  const {students, academy, gradeData, gradeError, fetchGrades} = useStore()
  const [sid, setSid] = useState(students[0]?.sid ?? 0)
  const showRegular = parentMenuVisible(academy, 'examsRegular')
  const showDaily = parentMenuVisible(academy, 'examsDaily')
  const [kindTab, setKindTab] = useState(showRegular ? 'ALL' : 'CLASS')

  useFocusEffect(
    useCallback(() => {
      if (sid) fetchGrades(sid)
    }, [sid, fetchGrades])
  )

  useEffect(() => {
    if (!sid && students[0]?.sid) setSid(students[0].sid)
  }, [students, sid])

  useEffect(() => {
    if (kindTab === 'ALL' && !showRegular && showDaily) setKindTab('CLASS')
    if (kindTab === 'CLASS' && !showDaily && showRegular) setKindTab('ALL')
  }, [kindTab, showRegular, showDaily])

  const stu = students.find(s => s.sid === sid)
  const hist = gradeData[sid]
  const visibleItems = (hist?.items || []).filter(it => parentExamItemVisible(academy, it.kind))
  const filtered = visibleItems.filter(it => isRegularExamKind(it.kind) ? kindTab === 'ALL' : kindTab === 'CLASS')
  const stats = summarizeGradeItems(filtered)
  const items = stats.items
  const chrono = [...items].slice().reverse()
  const maxBar = Math.max(100, ...chrono.map(it => it.maxScore || 100))
  const dlt = stats.latestDelta
  const kindTabs = [
    showRegular && { key: 'ALL', label: '정기고사/모의고사' },
    showDaily && { key: 'CLASS', label: '일일테스트' },
  ].filter(Boolean)
  const emptyTrend = kindTab === 'ALL' ? '아직 정기고사/모의고사 성적이 없습니다.' : '아직 일일테스트 성적이 없습니다.'
  const emptyList = kindTab === 'ALL' ? '등록된 정기고사/모의고사 결과가 없습니다.' : '등록된 일일테스트 결과가 없습니다.'

  return (
    <SafeAreaView style={{flex:1, backgroundColor:C.bg2}} edges={SAFE_TAB}>
      {students.length>1 && (
        <View style={{flexDirection:'row', backgroundColor:C.bg1,
          borderBottomWidth:1, borderBottomColor:C.bd}}>
          {students.map(st => (
            <TouchableOpacity key={st.sid} onPress={() => setSid(st.sid)}
              style={{flex:1, paddingVertical:12, alignItems:'center',
                borderBottomWidth:2.5,
                borderBottomColor:sid===st.sid?C.acc:'transparent'}}>
              <Text style={{fontSize:12,
                color:sid===st.sid?C.acc:C.s2,
                fontWeight:sid===st.sid?'700':'500'}}>{st.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{padding:r.pad}}>
          <Text style={{fontSize:18, fontWeight:'800', color:C.navy, marginBottom:4}}>
            {stu?.name || '자녀'} 성적
          </Text>
          <Text style={{fontSize:12, color:C.s3, marginBottom:14}}>
            {stu?.cls} · {stu?.grade}
          </Text>

          {!!gradeError && (
            <View style={{backgroundColor:C.err2, borderRadius:8, padding:10, marginBottom:14}}>
              <Text style={{fontSize:13, color:C.err}}>{gradeError}</Text>
              {__DEV__ ? (
                <Text style={{fontSize:11, color:C.s2, marginTop:6}}>{BASE_URL}</Text>
              ) : null}
            </View>
          )}

          {kindTabs.length > 1 && (
            <View style={{flexDirection:'row', gap:8, marginBottom:14}}>
              {kindTabs.map(tab => {
                const on = kindTab === tab.key
                return (
                  <TouchableOpacity key={tab.key} onPress={() => setKindTab(tab.key)}
                    activeOpacity={0.8}
                    style={{
                      flex:1, paddingVertical:10, borderRadius:12, alignItems:'center',
                      backgroundColor: on ? C.acc : C.bg1,
                      borderWidth:1, borderColor: on ? C.acc : C.bd,
                    }}>
                    <Text style={{fontSize:12, fontWeight: on ? '800' : '600', color: on ? '#fff' : C.s2}}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}

          <View style={{flexDirection:'row', gap:8, marginBottom:14}}>
            <Card style={{flex:1, padding:14, alignItems:'center'}}>
              <Text style={{fontSize:22, fontWeight:'800', color:C.acc}}>{stats.average ?? '—'}</Text>
              <Text style={{fontSize:11, color:C.s3, marginTop:2}}>평균 · {stats.examCount || 0}회</Text>
            </Card>
            <Card style={{flex:1, padding:14, alignItems:'center'}}>
              <Text style={{fontSize:16, fontWeight:'800',
                color: dlt>0 ? C.ok : dlt<0 ? C.err : C.navy}}>
                {dlt == null ? '—' : dlt>0 ? `▲ ${dlt}` : dlt<0 ? `▼ ${Math.abs(dlt)}` : '변동 없음'}
              </Text>
              <Text style={{fontSize:11, color:C.s3, marginTop:2}}>직전 시험 대비</Text>
            </Card>
          </View>

          <SectionTitle>점수 추이</SectionTitle>
          <Card style={{padding:14, marginBottom:16}}>
            {chrono.length === 0 ? (
              <Text style={{fontSize:13, color:C.s3, textAlign:'center', paddingVertical:12}}>{emptyTrend}</Text>
            ) : (
              <View style={{flexDirection:'row', alignItems:'flex-end', height:140, gap:8}}>
                {chrono.map(it => {
                  const h = it.score == null ? 6 : Math.max(8, Math.round((it.score / maxBar) * 100))
                  return (
                    <View key={it.examId} style={{flex:1, alignItems:'center', justifyContent:'flex-end'}}>
                      <Text style={{fontSize:10, fontWeight:'700', color:C.navy, marginBottom:4}}>
                        {it.score == null ? '—' : it.score}
                      </Text>
                      <View style={{
                        width:'70%', height:h, borderRadius:5,
                        backgroundColor: it.delta>0 ? C.ok : it.delta<0 ? C.err : C.acc,
                        opacity: it.score == null ? 0.35 : 1,
                      }}/>
                      <Text style={{fontSize:9, color:C.s3, marginTop:6}} numberOfLines={1}>
                        {(it.date||'').slice(5)}
                      </Text>
                    </View>
                  )
                })}
              </View>
            )}
          </Card>

          <SectionTitle>시험 결과</SectionTitle>
          {items.length === 0 && (
            <Text style={{fontSize:13, color:C.s3, paddingBottom:20}}>{emptyList}</Text>
          )}
          {items.map(it => (
            <Card key={it.examId} style={{padding:14, marginBottom:8}}>
              <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start'}}>
                <View style={{flex:1, paddingRight:10}}>
                  <Text style={{fontSize:14, fontWeight:'700', color:C.navy}}>{it.title}</Text>
                  <View style={{flexDirection:'row', alignItems:'center', marginTop:4, gap:6}}>
                    {!!it.kindLabel && (
                      <View style={{
                        backgroundColor: it.kind === 'ALL' ? C.acc + '22' : C.bg2,
                        paddingHorizontal:7, paddingVertical:2, borderRadius:8,
                      }}>
                        <Text style={{fontSize:10, fontWeight:'700', color: it.kind === 'ALL' ? C.acc : C.navy}}>
                          {it.kindLabel}
                        </Text>
                      </View>
                    )}
                    <Text style={{fontSize:11, color:C.s3}}>
                      {it.date}{it.subject ? ` · ${it.subject}` : ''}
                    </Text>
                  </View>
                  {it.classAvg != null && (
                    <Text style={{fontSize:11, color:C.s2, marginTop:4}}>
                      반 평균 {it.classAvg}점
                      {it.vsClassAvg != null
                        ? (it.vsClassAvg > 0 ? ` · +${it.vsClassAvg}` : it.vsClassAvg < 0 ? ` · ${it.vsClassAvg}` : ' · 평균과 같음')
                        : (it.score != null ? ` · ${it.score >= it.classAvg ? '평균 이상' : '평균 이하'}` : '')}
                    </Text>
                  )}
                  {!!it.comment && (
                    <Text style={{fontSize:12, color:C.slate, marginTop:6}}>{it.comment}</Text>
                  )}
                </View>
                <View style={{alignItems:'flex-end'}}>
                  <Text style={{fontSize:20, fontWeight:'800', color:C.navy}}>
                    {it.score == null ? '미응시' : it.score}
                    {it.score != null && (
                      <Text style={{fontSize:11, color:C.s3, fontWeight:'600'}}>/{it.maxScore}</Text>
                    )}
                  </Text>
                  {it.delta != null && (
                    <Text style={{fontSize:11, fontWeight:'700', marginTop:2,
                      color: it.delta>0 ? C.ok : it.delta<0 ? C.err : C.s2}}>
                      {it.delta>0 ? `▲ ${it.delta}` : it.delta<0 ? `▼ ${Math.abs(it.delta)}` : '변동 없음'}
                    </Text>
                  )}
                </View>
              </View>
              {sectionLine(it.sectionScores) ? (
                <Text style={{fontSize:11, color:C.s2, marginTop:8, lineHeight:18}}>
                  {sectionLine(it.sectionScores)}
                </Text>
              ) : null}
            </Card>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

/* ══════════════════════════════════════════════════════
   네비게이터
══════════════════════════════════════════════════════ */
const Tab   = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

const TABS = [
  {name:'Home',    label:'홈',        icon:'🏠', Screen:HomeScreen},
  {name:'Notice',  label:'공지',      ion:'megaphone-outline', Screen:NoticeScreen, menuKey:'notice'},
  {name:'ClassNotice', label:'알림장', ion:'journal-outline', Screen:ClassNoticeScreen, menuKey:'classNotice'},
  {name:'Attend',  label:'출석', ion:'checkmark-done-outline', Screen:AttendScreen, menuKey:'attend'},
  {name:'Homework',label:'숙제', ion:'create-outline', Screen:HomeworkScreen, menuKey:'homework'},
  {name:'Grades',  label:'성적',      ion:'stats-chart-outline', Screen:GradesScreen, menuKeys:['examsRegular','examsDaily']},
  {name:'MyPage',  label:'마이페이지', icon:'👤', Screen:MyPageScreen},
]

function MainTabs() {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const academy = useStore(s => s.academy)
  const visibleTabs = TABS.filter(t => {
    if (t.menuKeys) return t.menuKeys.some(k => parentMenuVisible(academy, k))
    if (t.menuKey) return parentMenuVisible(academy, t.menuKey)
    return true
  })
  /** 아이콘·라벨이 들어가는 본문 높이(추정) — 그 아래로 insets.bottom 만큼 패딩 */
  const tabContentH = Platform.OS === 'ios'
    ? Math.min(56, Math.max(48, 44 + width * 0.03))
    : Math.min(54, Math.max(48, 46 + width * 0.015))
  const tabBarH = tabContentH + insets.bottom
  const tabLabelSize = width < 340 ? 8 : width < 380 ? 8.5 : 9
  const tabIconSize = width < 340 ? 20 : 22

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          height: tabBarH,
          paddingBottom: insets.bottom,
          paddingTop: 6,
          backgroundColor: C.bg1,
          borderTopWidth: 0,
          borderTopColor: C.bd,
          shadowColor:'#0F172A',
          shadowOffset:{width:0,height:-2},
          shadowOpacity:0.07,
          shadowRadius:8,
          elevation:10,
        },
      }}>
      {visibleTabs.map(t => (
        <Tab.Screen key={t.name} name={t.name} component={t.Screen}
          options={{
            tabBarIcon: ({focused}) => (
              <View style={{alignItems:'center', gap:2}}>
                {t.ion
                  ? <Ionicons name={t.ion} size={tabIconSize} color={focused ? C.acc : C.s3} />
                  : <Text style={{fontSize:tabIconSize, opacity:focused?1:0.4}}>{t.icon}</Text>}
                <Text style={{fontSize:tabLabelSize,
                  color:focused?C.acc:C.s3,
                  fontWeight:focused?'700':'400'}}>{t.label}</Text>
              </View>
            ),
          }}/>
      ))}
    </Tab.Navigator>
  )
}

function RootNav() {
  const user = useStore(s => s.user)
  // 로그인 ↔ 메인 전환 시 네비게이터 상태가 꼬이면 Metro가 리로드를 반복할 수 있어 key 로 스택을 분리한다.
  return (
    <Stack.Navigator
      key={user ? 'main' : 'auth'}
      screenOptions={{ headerShown: false }}
    >
      {user ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </>
      )}
    </Stack.Navigator>
  )
}

// JS 렌더링/생명주기에서 예외가 발생하면 '흰 화면' 대신
// 화면에 에러 메시지를 보여주기 위한 안전장치.
class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    // 개발자 콘솔에도 남겨서 원인 파악을 돕는다.
    console.error('[ParentApp] uncaught render error:', error)
    console.error(info)
    this.setState({ info })
  }
  render() {
    if (!this.state.error) return this.props.children
    const err = this.state.error
    const msg = err?.message ? String(err.message) : String(err)
    const stack = this.state.info?.componentStack || ''

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#F04438', marginBottom: 10 }}>
            앱 오류 발생 (화면에 표시)
          </Text>
          <Text style={{ fontSize: 12, color: '#111', marginBottom: 12 }} selectable>
            {msg}
          </Text>
          {stack ? (
            <Text style={{ fontSize: 11, color: '#444' }} selectable>
              {stack}
            </Text>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    )
  }
}

export default function App() {
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data || {}
      if (data.type === 'class_notice' && data.classNoticeId) {
        if (!parentMenuVisible(useStore.getState().academy, 'classNotice')) return
        const classNoticeId = String(data.classNoticeId)
        const academyId = data.academyId ? String(data.academyId) : undefined
        const params = { classNoticeId, academyId }
        _pendingNoticeNavigation = { screen: 'ClassNotice', params }
        if (navigationRef.isReady()) {
          navigationRef.navigate('Main', { screen: 'ClassNotice', params })
        }
        return
      }
      if (data.type === 'notice' && data.noticeId) {
        if (!parentMenuVisible(useStore.getState().academy, 'notice')) return
        const noticeId = String(data.noticeId)
        const academyId = data.academyId ? String(data.academyId) : undefined
        const params = { noticeId, academyId }
        _pendingNoticeNavigation = { screen: 'Notice', params }
        if (navigationRef.isReady()) {
          navigationRef.navigate('Main', { screen: 'Notice', params })
        }
      }
    })
    return () => {
      sub.remove()
    }
  }, [])

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <RootErrorBoundary>
          <RootNav/>
        </RootErrorBoundary>
      </NavigationContainer>
    </SafeAreaProvider>
  )
}
