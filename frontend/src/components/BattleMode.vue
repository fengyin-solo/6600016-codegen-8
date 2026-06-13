<template>
  <div class="flex flex-col gap-4">
    <div class="bg-gray-900 rounded-xl p-4">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-amber-300 font-bold text-xl">莫尔斯码对战模式</h3>
        <div v-if="store.battle.phase !== 'setup'" class="text-gray-400">
          第 {{ store.battle.currentRound }} / {{ store.battle.totalRounds }} 回合
        </div>
      </div>

      <div v-if="store.battle.phase !== 'setup'" class="grid grid-cols-2 gap-4 mb-4">
        <div class="bg-gray-800 rounded-lg p-3" :class="{ 'ring-2 ring-amber-500': store.battle.currentSender === 1 }">
          <div class="text-lg font-bold" :class="store.battle.currentSender === 1 ? 'text-amber-400' : 'text-gray-300'">
            {{ store.battle.players[0].name }}
          </div>
          <div class="text-sm text-gray-400">
            得分: <span class="text-green-400">{{ getStats(1).score }}</span>
            准确率: <span class="text-amber-400">{{ (getStats(1).accuracy * 100).toFixed(0) }}%</span>
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-3" :class="{ 'ring-2 ring-amber-500': store.battle.currentSender === 2 }">
          <div class="text-lg font-bold" :class="store.battle.currentSender === 2 ? 'text-amber-400' : 'text-gray-300'">
            {{ store.battle.players[1].name }}
          </div>
          <div class="text-sm text-gray-400">
            得分: <span class="text-green-400">{{ getStats(2).score }}</span>
            准确率: <span class="text-amber-400">{{ (getStats(2).accuracy * 100).toFixed(0) }}%</span>
          </div>
        </div>
      </div>

      <div v-if="store.battle.phase === 'setup'" class="flex flex-col gap-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="text-gray-400 text-sm">玩家 1 名称</label>
            <input v-model="player1Name" class="w-full bg-gray-800 rounded px-3 py-2 mt-1" placeholder="输入名称" />
          </div>
          <div>
            <label class="text-gray-400 text-sm">玩家 2 名称</label>
            <input v-model="player2Name" class="w-full bg-gray-800 rounded px-3 py-2 mt-1" placeholder="输入名称" />
          </div>
        </div>
        <div>
          <label class="text-gray-400 text-sm">对战回合数</label>
          <select v-model.number="totalRounds" class="w-full bg-gray-800 rounded px-3 py-2 mt-1">
            <option :value="1">1 回合</option>
            <option :value="3">3 回合</option>
            <option :value="5">5 回合</option>
          </select>
        </div>
        <button @click="startBattle" class="bg-amber-500 text-black px-6 py-3 rounded-lg text-lg font-bold hover:bg-amber-400">
          开始对战
        </button>
      </div>

      <div v-if="store.battle.phase === 'senderTurn'" class="flex flex-col gap-4">
        <div class="text-center py-2">
          <span class="text-amber-400 font-bold text-lg">{{ currentSender.name }}</span>
          <span class="text-gray-300"> 请输入要发送的文本</span>
        </div>
        <textarea v-model="store.inputText" class="w-full h-24 bg-gray-800 rounded p-3 text-white resize-none"
          placeholder="输入英文文本，最多20个字符..." maxlength="20" />
        <div class="text-green-400 font-mono text-lg text-center">
          {{ textToMorse(store.inputText.toUpperCase()) || '莫尔斯码预览...' }}
        </div>
        <div class="flex gap-2 justify-center">
          <button @click="playOriginalMorse" :disabled="store.isPlaying"
            class="bg-green-600 px-4 py-2 rounded hover:bg-green-500 disabled:opacity-50">
            {{ store.isPlaying ? '播放中...' : '🔊 预览音频' }}
          </button>
          <button @click="sendToReceiver" :disabled="!store.inputText.trim()"
            class="bg-amber-500 text-black px-6 py-2 rounded font-bold hover:bg-amber-400 disabled:opacity-50">
            发送给 {{ currentReceiver.name }}
          </button>
        </div>
      </div>

      <div v-if="store.battle.phase === 'receiverTurn'" class="flex flex-col gap-4">
        <div class="text-center py-2">
          <span class="text-amber-400 font-bold text-lg">{{ currentReceiver.name }}</span>
          <span class="text-gray-300"> 请接收并译码</span>
        </div>
        <div class="bg-gray-800 rounded-lg p-4">
          <div class="text-center text-gray-400 text-sm mb-2">
            按住空格键或点击下方按钮发送信号
          </div>
          <div class="text-center text-gray-400 text-xs mb-4">
            短按 = . (点) | 长按 = - (划) | 停顿 = 间隔
          </div>
          <button
            @mousedown="handleKeyDown"
            @mouseup="handleKeyUp"
            @mouseleave="handleKeyUp"
            @touchstart.prevent="handleKeyDown"
            @touchend.prevent="handleKeyUp"
            class="w-48 h-48 rounded-full text-4xl font-bold transition-all mx-auto block"
            :class="store.keyPressed
              ? 'bg-red-500 text-white scale-105 shadow-lg shadow-red-500/50'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'">
            {{ store.keyPressed ? '● 发送中' : '● 按键' }}
          </button>
        </div>
        <div class="bg-gray-800 rounded-lg p-4">
          <div class="text-gray-400 text-sm mb-2">接收到的莫尔斯码:</div>
          <div class="text-green-400 font-mono text-xl min-h-10 break-all">
            {{ store.battle.inputBuffer || '...' }}
          </div>
          <div class="text-gray-400 text-sm mt-2">译码结果:</div>
          <div class="text-amber-400 font-mono text-xl">
            {{ morseToText(store.battle.inputBuffer.trim()) || '...' }}
          </div>
        </div>
        <div class="flex gap-2 justify-center">
          <button @click="playOriginalMorse" :disabled="store.isPlaying"
            class="bg-green-600 px-4 py-2 rounded hover:bg-green-500 disabled:opacity-50">
            🔊 重听
          </button>
          <button @click="store.clearBattleInput()" class="bg-gray-600 px-4 py-2 rounded hover:bg-gray-500">
            清除
          </button>
          <button @click="store.submitReceiverInput()" class="bg-amber-500 text-black px-6 py-2 rounded font-bold hover:bg-amber-400">
            提交答案
          </button>
        </div>
        <div class="text-center text-gray-400 text-sm">
          用时: {{ elapsedTime }}s
        </div>
      </div>

      <div v-if="store.battle.phase === 'roundResult'" class="flex flex-col gap-4">
        <div class="text-center py-2">
          <span class="text-amber-400 font-bold text-lg">回合结果</span>
        </div>
        <div class="bg-gray-800 rounded-lg p-4 grid grid-cols-2 gap-4">
          <div>
            <div class="text-gray-400 text-sm">原始文本</div>
            <div class="text-white text-xl font-mono">{{ lastRound?.originalText }}</div>
            <div class="text-green-400 font-mono text-sm mt-1">{{ lastRound?.originalMorse }}</div>
          </div>
          <div>
            <div class="text-gray-400 text-sm">接收译码</div>
            <div class="text-amber-400 text-xl font-mono">{{ lastRound?.decodedText }}</div>
            <div class="text-green-400 font-mono text-sm mt-1">{{ lastRound?.receivedMorse }}</div>
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-4 grid grid-cols-3 gap-4 text-center">
          <div>
            <div class="text-gray-400 text-sm">准确率</div>
            <div class="text-3xl font-bold" :class="accuracyColor">{{ Math.round((lastRound?.accuracy || 0) * 100) }}%</div>
          </div>
          <div>
            <div class="text-gray-400 text-sm">响应时间</div>
            <div class="text-3xl font-bold text-blue-400">{{ ((lastRound?.responseTime || 0) / 1000).toFixed(1) }}s</div>
          </div>
          <div>
            <div class="text-gray-400 text-sm">得分</div>
            <div class="text-3xl font-bold text-green-400">+{{ Math.round((lastRound?.accuracy || 0) * 100) }}</div>
          </div>
        </div>
        <button @click="store.nextRound()" class="bg-amber-500 text-black px-6 py-3 rounded-lg text-lg font-bold hover:bg-amber-400">
          {{ isBattleOver ? '查看最终结果' : '下一回合' }}
        </button>
      </div>

      <div v-if="store.battle.phase === 'battleResult'" class="flex flex-col gap-4">
        <div class="text-center py-4">
          <div class="text-3xl font-bold text-amber-400 mb-2">对战结束!</div>
          <div v-if="winner" class="text-2xl text-green-400 font-bold">
            🏆 {{ winner.name }} 获胜!
          </div>
          <div v-else class="text-2xl text-gray-400">
            🤝 平局!
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-4">
          <div class="grid grid-cols-2 gap-4">
            <div class="text-center p-4 rounded-lg" :class="winner?.id === 1 ? 'bg-amber-900/30' : ''">
              <div class="text-xl font-bold text-amber-400">{{ store.battle.players[0].name }}</div>
              <div class="text-4xl font-bold text-white mt-2">{{ getStats(1).score }}</div>
              <div class="text-gray-400 text-sm mt-2">
                准确率: {{ (getStats(1).accuracy * 100).toFixed(0) }}%
              </div>
              <div class="text-gray-400 text-sm">
                平均用时: {{ (getStats(1).avgResponseTime / 1000).toFixed(1) }}s
              </div>
            </div>
            <div class="text-center p-4 rounded-lg" :class="winner?.id === 2 ? 'bg-amber-900/30' : ''">
              <div class="text-xl font-bold text-amber-400">{{ store.battle.players[1].name }}</div>
              <div class="text-4xl font-bold text-white mt-2">{{ getStats(2).score }}</div>
              <div class="text-gray-400 text-sm mt-2">
                准确率: {{ (getStats(2).accuracy * 100).toFixed(0) }}%
              </div>
              <div class="text-gray-400 text-sm">
                平均用时: {{ (getStats(2).avgResponseTime / 1000).toFixed(1) }}s
              </div>
            </div>
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-4">
          <div class="text-gray-400 text-sm mb-2">对战记录</div>
          <div class="max-h-48 overflow-y-auto">
            <div v-for="(round, idx) in store.battle.rounds" :key="round.id" class="bg-gray-700 rounded p-2 mb-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-300">第 {{ Math.floor(idx / 2) + 1 }} 回合</span>
                <span class="text-gray-400">{{ store.battle.players.find(p => p.id === round.receiverId)?.name }} 接收</span>
              </div>
              <div class="mt-1">
                <span class="text-white">{{ round.originalText }}</span>
                <span class="text-gray-400"> → </span>
                <span class="text-amber-400">{{ round.decodedText }}</span>
                <span class="text-green-400 ml-2">{{ (round.accuracy * 100).toFixed(0) }}%</span>
                <span class="text-blue-400 ml-2">{{ (round.responseTime / 1000).toFixed(1) }}s</span>
              </div>
            </div>
          </div>
        </div>
        <button @click="store.resetBattle()" class="bg-amber-500 text-black px-6 py-3 rounded-lg text-lg font-bold hover:bg-amber-400">
          再来一局
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useMorseStore } from '../store/morse'
import { textToMorse, morseToText } from '../utils/morse-code'

const store = useMorseStore()

const player1Name = ref('')
const player2Name = ref('')
const totalRounds = ref(3)
const elapsedTime = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const currentSender = computed(() =>
  store.battle.players.find(p => p.id === store.battle.currentSender)!
)

const currentReceiver = computed(() =>
  store.battle.players.find(p => p.id === store.battle.currentReceiver)!
)

const lastRound = computed(() =>
  store.battle.rounds[store.battle.rounds.length - 1]
)

const accuracyColor = computed(() => {
  const acc = lastRound.value?.accuracy || 0
  if (acc >= 0.8) return 'text-green-400'
  if (acc >= 0.5) return 'text-amber-400'
  return 'text-red-400'
})

const isBattleOver = computed(() => {
  const nextRoundNum = store.battle.currentSender === 2
    ? store.battle.currentRound + 1
    : store.battle.currentRound
  return nextRoundNum > store.battle.totalRounds
})

const winner = computed(() => store.getWinner())

function getStats(id: number) {
  return store.getPlayerStats(id)
}

function startBattle() {
  store.initBattle(player1Name.value, player2Name.value, totalRounds.value)
}

function playOriginalMorse() {
  const morse = textToMorse(store.inputText.toUpperCase())
  store.playMorse(morse)
}

function sendToReceiver() {
  store.setSenderText(store.inputText)
  playOriginalMorse()
  startTimer()
}

function startTimer() {
  elapsedTime.value = 0
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (store.battle.phase === 'receiverTurn') {
      elapsedTime.value = Math.floor((Date.now() - store.battle.roundStartTime) / 1000)
    }
  }, 100)
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function handleKeyDown(e?: Event) {
  e?.preventDefault()
  store.keyDown()
}

function handleKeyUp(e?: Event) {
  e?.preventDefault()
  store.keyUp()
}

function handleKeyDownEvent(e: KeyboardEvent) {
  if (e.code === 'Space' && store.battle.phase === 'receiverTurn') {
    e.preventDefault()
    store.keyDown()
  }
}

function handleKeyUpEvent(e: KeyboardEvent) {
  if (e.code === 'Space' && store.battle.phase === 'receiverTurn') {
    e.preventDefault()
    store.keyUp()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDownEvent)
  window.addEventListener('keyup', handleKeyUpEvent)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDownEvent)
  window.removeEventListener('keyup', handleKeyUpEvent)
  stopTimer()
})
</script>
