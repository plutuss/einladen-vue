<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { config } from './config'
import { language, messages } from './locales'

const viewport = ref(null)
const invitation = ref(null)
const cardScale = ref(1)
let resizeObserver
const fitInvitation = () => {
  if (!viewport.value || !invitation.value) return
  const availableHeight = viewport.value.clientHeight - 24
  cardScale.value = Math.min(1, Math.max(0, availableHeight / invitation.value.offsetHeight))
}
onMounted(() => {
  resizeObserver = new ResizeObserver(fitInvitation)
  resizeObserver.observe(viewport.value)
  resizeObserver.observe(invitation.value)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  clearTimeout(noButtonTimer)
})

const showForm = ref(false)
const isSubmitted = ref(false)
const isMusicEnabled = ref(false)

const selectedDate = ref('')
const selectedTime = ref('')
const selectedPlan = ref('')

const t = messages
const secretOpen = ref(false)
const isSubmitting = ref(false)
const submitError = ref('')
const declined = ref(false)
const noButtonHidden = ref(false)
let noButtonTimer
const teaseNoButton = () => {
  declined.value = true
  noButtonHidden.value = true
  clearTimeout(noButtonTimer)
  noButtonTimer = setTimeout(() => { noButtonHidden.value = false }, 850)
}
const greetingText = computed(() => `${t.greeting}${config.recipientName ? `, ${config.recipientName}` : ''} 💕`)
const plans = config.plans.filter(id => t.plans[id]).map(value => ({ value, ...t.plans[value] }))
const today = new Date()
const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
const petals = Array.from({ length: config.effects.petals ? 30 : 0 }, (_, index) => ({
  id: index,
  left: Math.floor(Math.random() * 100),
  delay: Math.random() * 8,
  duration: 8 + Math.random() * 10,
  size: 14 + Math.random() * 18,
  opacity: 0.35 + Math.random() * 0.55,
}))

const hearts = Array.from({ length: config.effects.hearts ? 12 : 0 }, (_, index) => ({
  id: index,
  left: Math.floor(Math.random() * 100),
  top: Math.floor(Math.random() * 100),
  delay: Math.random() * 4,
}))

const selectedPlanData = computed(() => {
  return plans.find((plan) => plan.value === selectedPlan.value)
})

const isFormValid = computed(() => {
  return selectedDate.value >= minDate && selectedTime.value && selectedPlanData.value
})

const youtubeVideoId = computed(() => {
  const url = config.music.url.trim()

  if (!url) {
    return null
  }

  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return null
    const host = parsed.hostname
    let id = null
    if (host === 'youtu.be') id = parsed.pathname.split('/')[1]
    if (['youtube.com', 'www.youtube.com', 'music.youtube.com', 'm.youtube.com'].includes(host)) {
      id = parsed.searchParams.get('v')
      if (!id && /^\/(embed|shorts)\//.test(parsed.pathname)) id = parsed.pathname.split('/')[2]
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id || '') ? id : null
  } catch {
    return null
  }

})

const youtubeEmbedUrl = computed(() => {
  if (!youtubeVideoId.value) {
    return null
  }

  const params = new URLSearchParams({
    autoplay: '1',
    controls: '0',
    rel: '0',
    start: String(config.music.start),
    end: String(config.music.end),
    playsinline: '1',
  })

  return `https://www.youtube.com/embed/${youtubeVideoId.value}?${params.toString()}`
})

const enableMusic = () => {
  isMusicEnabled.value = true
}

const acceptInvite = () => {
  showForm.value = true
}

const selectPlan = (plan) => {
  selectedPlan.value = plan.value
}

const submitAnswer = async () => {
  if (!isFormValid.value || isSubmitting.value) return
  isSubmitting.value = true
  submitError.value = ''
  try {
    if (config.responseEndpoint) {
      const response = await fetch(config.responseEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate.value, time: selectedTime.value, plan: selectedPlan.value, planLabel: selectedPlanData.value.label, language: config.language }),
      })
      if (!response.ok) throw new Error('Response failed')
    }
    isSubmitted.value = true
  } catch {
    submitError.value = t.error
  } finally {
    isSubmitting.value = false
  }
}

const saveCalendar = () => {
  const escape = value => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
  const start = new Date(`${selectedDate.value}T${selectedTime.value}`)
  const end = new Date(start.getTime() + config.dateDurationMinutes * 60000)
  const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Einladen//Invitation//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@einladen`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escape(t.calendarTitle)}`, `DESCRIPTION:${escape(selectedPlanData.value.label)}`, `LOCATION:${escape(config.location)}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'date.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <div ref="viewport" class="invitation-viewport relative overflow-hidden bg-gradient-to-br from-rose-100 via-pink-100 to-purple-100">

    <iframe
        v-if="isMusicEnabled && youtubeEmbedUrl"
        :src="youtubeEmbedUrl"
        class="absolute h-0 w-0 opacity-0"
        allow="autoplay; encrypted-media"
        :title="t.musicTitle" tabindex="-1"
    ></iframe>

    <div class="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-pink-300/40 blur-3xl"></div>
    <div class="pointer-events-none absolute -right-32 top-24 h-96 w-96 rounded-full bg-purple-300/40 blur-3xl"></div>
    <div class="pointer-events-none absolute bottom-0 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-rose-300/30 blur-3xl"></div>

    <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden">
      <span
          v-for="petal in petals"
          :key="petal.id"
          class="petal"
          :style="{
          left: `${petal.left}%`,
          width: `${petal.size}px`,
          height: `${petal.size * 1.35}px`,
          animationDelay: `${petal.delay}s`,
          animationDuration: `${petal.duration}s`,
          opacity: petal.opacity,
        }"
      ></span>
    </div>

    <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden">
      <span
          v-for="heart in hearts"
          :key="heart.id"
          class="floating-heart"
          :style="{
          left: `${heart.left}%`,
          top: `${heart.top}%`,
          animationDelay: `${heart.delay}s`,
        }"
      >
        ❤
      </span>
    </div>

    <div class="invitation-position relative z-10">
      <div ref="invitation" class="invitation-fit" :style="{ transform: `scale(${cardScale})` }">
        <div v-if="isMusicEnabled" class="mb-4 text-center">
          <button type="button" class="rounded-full bg-white/90 px-5 py-3 font-bold text-pink-700 shadow-sm" @click="isMusicEnabled = false">{{ t.musicOff }}</button>
        </div>
        <div class="invitation-card relative overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/75 p-5 shadow-2xl shadow-pink-200/70 backdrop-blur-xl sm:rounded-[2.5rem] sm:p-8 md:p-10">

          <div class="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-pink-300/30"></div>
          <div class="absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-purple-300/20"></div>

          <template v-if="!showForm && !isSubmitted">
            <div class="invitation-screen relative text-center">
              <div class="heartbeat mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-4xl shadow-lg shadow-pink-300/60 sm:h-24 sm:w-24 sm:text-5xl">
                💌
              </div>

              <p class="mb-3 text-sm font-bold uppercase tracking-[0.22em] text-pink-500 sm:text-base">

                {{ t.eyebrow }}

              </p>

              <p class="mb-3 text-2xl font-extrabold text-pink-600 sm:text-3xl">

                {{ greetingText }}

              </p>

              <h1 class="mb-5 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl md:text-6xl">

                {{ t.title }}

              </h1>

              <p class="mx-auto mb-7 max-w-md text-lg leading-8 text-gray-700 sm:text-xl">
                {{ t.intro }}
              </p>

              <button
                  v-if="config.music.enabled && youtubeEmbedUrl && !isMusicEnabled"
                  type="button"
                  @click="enableMusic"
                  class="group mb-8 inline-flex items-center justify-center gap-3 rounded-3xl border border-pink-100 bg-white/95 px-8 py-6 text-base font-extrabold text-pink-600 shadow-xl shadow-pink-100/80 ring-1 ring-white/80 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-2xl active:scale-95 sm:text-lg"
              >
                <span class="flex h-9 w-9 items-center justify-center rounded-full bg-pink-100 text-lg transition group-hover:bg-pink-200">
                  ▶
                </span>
                {{ t.musicOn }}
              </button>

              <div class="invite-actions relative mt-2 flex items-center justify-center gap-3">

                <button

                    @click="acceptInvite"

                    class="group relative min-h-16 w-full overflow-hidden rounded-3xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 px-12 py-5 text-xl font-extrabold text-white shadow-xl shadow-pink-300/70 transition duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl active:scale-95 sm:w-auto sm:min-w-48"

                >

    <span class="relative z-10 flex items-center justify-center gap-3">

      {{ t.yes }}

      <span class="text-3xl">💖</span>

    </span>

                  <span class="absolute inset-0 -translate-x-full bg-white/25 transition duration-500 group-hover:translate-x-0"></span>

                  <span class="absolute -right-6 -top-6 h-16 w-16 rounded-full bg-white/20 blur-xl"></span>

                </button>

                <button
                    type="button"
                    class="no-button"
                    :class="{ 'is-hiding': noButtonHidden }"
                    @click="teaseNoButton"
                >
                  <span class="no-button-visual">{{ t.no }}</span>
                </button>

              </div>
              <div v-if="config.secretNote.enabled" class="mt-6">
                <button type="button" class="text-pink-600 underline underline-offset-4" :aria-expanded="secretOpen" @click="secretOpen = !secretOpen">{{ t.secret }}</button>
                <p v-if="secretOpen" class="secret-note mt-4 rounded-2xl bg-rose-50 p-5 text-gray-700">{{ config.secretNote.text[config.language] || t.note }}</p>
              </div>
              <p class="mt-10 text-sm font-medium text-gray-500">
                {{ declined ? t.noPressure : t.hint }}
              </p>
            </div>
          </template>

          <template v-else-if="showForm && !isSubmitted">
            <div class="invitation-screen form-screen relative">
              <div class="mb-7 text-center">
                <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-pink-100 text-3xl shadow-inner sm:h-20 sm:w-20 sm:text-4xl">
                  🌹
                </div>

                <h2 class="mb-3 text-3xl font-extrabold text-gray-900 sm:text-4xl">
                  {{ t.formTitle }}
                </h2>

                <p class="text-base text-gray-600 sm:text-lg">
                  {{ t.formIntro }}
                </p>
              </div>

              <form class="date-form" @submit.prevent="submitAnswer">
                <div class="date-field">
                  <label for="date" class="mb-2 block text-base font-extrabold text-gray-700">
                    {{ t.date }}
                  </label>
                  <input
                      v-model="selectedDate"
                      id="date" required :min="minDate" type="date"
                      class="w-full rounded-2xl border border-pink-100 bg-white/90 px-4 py-4 text-base text-gray-800 shadow-sm outline-none transition focus:border-pink-400 focus:ring-4 focus:ring-pink-100 sm:text-lg"
                  />
                </div>

                <div class="date-field">
                  <label for="time" class="mb-2 block text-base font-extrabold text-gray-700">
                    {{ t.time }}
                  </label>
                  <input
                      v-model="selectedTime"
                      id="time" required type="time"
                      class="w-full rounded-2xl border border-pink-100 bg-white/90 px-4 py-4 text-base text-gray-800 shadow-sm outline-none transition focus:border-pink-400 focus:ring-4 focus:ring-pink-100 sm:text-lg"
                  />
                </div>

                <div class="plan-field">
                  <p id="plan-label" class="mb-3 block text-base font-extrabold text-gray-700">
                    {{ t.choose }}
                  </p>

                  <button type="button" class="mb-4 text-pink-600 underline underline-offset-4" @click="selectedPlan = plans[Math.floor(Math.random() * plans.length)]?.value || ''">{{ t.random }}</button>
                  <div class="plan-grid grid gap-2" role="group" aria-labelledby="plan-label">
                    <button
                        v-for="plan in plans"
                        :key="plan.value" :aria-pressed="selectedPlan === plan.value"
                        type="button"
                        @click="selectPlan(plan)"
                        class="rounded-3xl border p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-5"
                        :class="selectedPlan === plan.value
                        ? 'border-pink-400 bg-pink-50 shadow-lg shadow-pink-100'
                        : 'border-pink-100 bg-white/75 hover:border-pink-300'"
                    >
                      <div class="flex items-start justify-between gap-4">
                        <div>
                          <p class="text-base font-extrabold text-gray-900 sm:text-lg">
                            {{ plan.label }}
                          </p>
                          <p class="plan-description mt-1 text-sm leading-6 text-gray-500 sm:text-base">
                            {{ plan.description }}
                          </p>
                        </div>

                        <span
                            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-extrabold"
                            :class="selectedPlan === plan.value
                            ? 'border-pink-500 bg-pink-500 text-white'
                            : 'border-gray-300 text-transparent'"
                        >
                          ✓
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                <button
                    type="submit"
                    :disabled="!isFormValid || isSubmitting"
                    class="group relative w-full overflow-hidden rounded-3xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 py-5 text-xl font-extrabold text-white shadow-xl shadow-pink-300/60 transition duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-2xl active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:scale-100"
                >
                  <span class="relative z-10">
                    {{ isSubmitting ? t.sending : (config.responseEndpoint ? t.submit : t.save) }}
                  </span>

                  <span class="absolute inset-0 -translate-x-full bg-white/25 transition duration-500 group-hover:translate-x-0"></span>
                </button>
                <p v-if="submitError" role="alert" class="text-rose-700">{{ submitError }}</p>
                <button type="button" class="text-pink-600" @click="showForm = false">{{ t.back }}</button>
              </form>
            </div>
          </template>

          <template v-else>
            <div class="invitation-screen relative text-center">
              <div class="heartbeat mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-5xl shadow-xl shadow-pink-300/60">
                💖
              </div>

              <h2 class="mb-4 text-4xl font-extrabold text-gray-900 sm:text-5xl">
                {{ t.success }}
              </h2>

              <p class="mb-6 text-lg leading-8 text-gray-700">
                {{ config.responseEndpoint ? t.successBody : t.localBody }}
              </p>

              <div class="rounded-3xl bg-white/85 p-5 text-left text-base shadow-inner ring-1 ring-pink-100 sm:text-lg">
                <p class="mb-3 text-sm text-gray-500">
                  {{ t.yourChoice }}
                </p>

                <div class="space-y-2 text-gray-800">
                  <p>
                    <strong>{{ t.dateSummary }}</strong> {{ new Intl.DateTimeFormat(language).format(new Date(`${selectedDate}T12:00:00`)) }}
                  </p>
                  <p>
                    <strong>{{ t.timeSummary }}</strong> {{ selectedTime }}
                  </p>
                  <p>
                    <strong>{{ t.planSummary }}</strong> {{ selectedPlanData?.label }}
                  </p>
                </div>
              </div>

              <button type="button" class="mt-6 rounded-2xl bg-pink-600 px-6 py-4 font-bold text-white" @click="saveCalendar">{{ t.calendar }}</button>
              <p class="mt-6 text-base font-bold text-pink-500">
                {{ t.bye }}
              </p>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>

</template>

<style scoped>
.invitation-viewport {
  width: 100%;
  height: 100vh;
  height: 100dvh;
}
.invitation-position {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}
.invitation-fit {
  width: min(100%, 560px);
  flex-shrink: 0;
  transform-origin: center;
  /* Keep natural dimensions so fitting responds to notes, errors and every step. */
  min-width: 0;
}
.invitation-card { padding: clamp(16px, 3vh, 28px); }
.invitation-screen > .heartbeat,
.form-screen > div:first-child > div:first-child {
  width: 56px;
  height: 56px;
  font-size: 30px;
  margin-bottom: 12px;
}
.invitation-screen h1 {
  font-size: clamp(28px, 5vh, 42px);
  line-height: 1.12;
  margin-bottom: 12px;
}
.invitation-screen h2 {
  font-size: clamp(26px, 4vh, 36px);
  margin-bottom: 8px;
}
.invitation-screen > p { margin-bottom: 10px; }
.invitation-screen > p.max-w-md {
  font-size: 16px;
  line-height: 1.5;
  margin-bottom: 16px;
}
.invitation-screen > button { padding: 12px 20px; margin: 8px 0 16px; }
.invite-actions > button {
  min-width: 0;
  min-height: 48px;
  flex: 1;
  padding: 10px 12px;
  font-size: 16px;
}
/* The hit area stays still while its visual shrinks, preventing hover flicker. */
.invite-actions > .no-button {
  align-self: stretch;
  display: flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 24px;
}
.no-button-visual {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 48px;
  padding: 10px 12px;
  border: 1px solid #fce7f3;
  border-radius: inherit;
  background: rgb(255 255 255 / 95%);
  color: #374151;
  font-weight: 800;
  box-shadow: 0 10px 24px rgb(251 207 232 / 45%);
  pointer-events: none;
  transform-origin: center;
  transition: transform 500ms cubic-bezier(.22, 1, .36, 1), opacity 350ms ease;
}
.no-button.is-hiding .no-button-visual {
  transform: translateY(6px) scale(.15) rotate(-8deg);
  opacity: 0;
}
@media (hover: hover) and (pointer: fine) {
  .no-button:hover:not(:focus-visible) .no-button-visual {
    transform: translateY(6px) scale(.15) rotate(-8deg);
    opacity: 0;
  }
}
.no-button:focus-visible .no-button-visual {
  transform: none;
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .no-button .no-button-visual {
    transform: none !important;
    opacity: 1 !important;
  }
}
.invitation-screen > .mt-6 { margin-top: 14px; }
.invitation-screen > .mt-10 { margin-top: 16px; margin-bottom: 0; }
.secret-note { margin-top: 10px; padding: 12px; }
.form-screen > div:first-child { margin-bottom: 16px; }
.date-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}
.date-form > :not(.date-field) { grid-column: 1 / -1; }
.date-field { min-width: 0; }
.date-field input { min-width: 0; max-width: 100%; padding: 10px; font-size: 16px; }
.date-field label, #plan-label { margin-bottom: 6px; font-size: 14px; }
.plan-field > button { margin-bottom: 10px; font-size: 14px; }
.plan-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.plan-grid > button { padding: 10px; border-radius: 16px; }
.plan-grid > button:last-child:nth-child(odd) { grid-column: 1 / -1; }
.plan-grid p:first-child { font-size: 14px; }
.plan-grid .plan-description { font-size: 12px; line-height: 1.35; }
.plan-grid .flex { gap: 6px; }
.plan-grid span { width: 22px; height: 22px; }
.date-form > button[type='submit'] { padding: 12px; font-size: 16px; }
.date-form > button:last-child { justify-self: center; }
@media (max-height: 700px) {
  .invitation-screen > .heartbeat,
  .form-screen > div:first-child > div:first-child { display: none; }
  .plan-description { display: none; }
  .invitation-screen > p { font-size: 14px; }
  .invitation-screen > p.text-pink-600 { font-size: 22px; }
  .invitation-screen > .mt-10 { margin-top: 10px; }
  .invitation-screen > button { margin-bottom: 10px; }
  .invitation-screen > .mt-6 { margin-top: 10px; }
}


.petal {
  position: absolute;
  top: -40px;
  display: block;
  border-radius: 80% 0 80% 0;
  background: linear-gradient(135deg, rgba(244, 114, 182, 0.95), rgba(251, 207, 232, 0.85));
  animation-name: fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  transform: rotate(45deg);
}

.petal::after {
  content: '';
  position: absolute;
  inset: 20%;
  border-radius: inherit;
  background: rgba(255, 255, 255, 0.25);
}

.floating-heart {
  position: absolute;
  color: rgba(244, 114, 182, 0.25);
  font-size: 22px;
  animation: floatHeart 5s ease-in-out infinite;
}

.heartbeat {
  animation: heartbeat 1.8s ease-in-out infinite;
}

@keyframes fall {
  0% {
    transform: translate3d(0, -60px, 0) rotate(0deg);
  }

  50% {
    transform: translate3d(60px, 50vh, 0) rotate(180deg);
  }

  100% {
    transform: translate3d(-40px, 110vh, 0) rotate(360deg);
  }
}

@keyframes floatHeart {
  0%,
  100% {
    transform: translateY(0) scale(1);
  }

  50% {
    transform: translateY(-18px) scale(1.15);
  }
}

@keyframes heartbeat {
  0%,
  100% {
    transform: scale(1);
  }

  14% {
    transform: scale(1.08);
  }

  28% {
    transform: scale(1);
  }

  42% {
    transform: scale(1.08);
  }

  70% {
    transform: scale(1);
  }
}

@media (max-width: 640px) {
  .petal {
    animation-duration: 12s;
  }

  .floating-heart {
    font-size: 18px;
  }
}
</style>
