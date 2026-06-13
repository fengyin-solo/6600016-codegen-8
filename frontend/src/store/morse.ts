import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { MORSE_TABLE, REVERSE_TABLE, textToMorse, morseToText } from '../utils/morse-code'
import type { TrainMode, HistoryEntry, BattleState, BattlePhase, BattleRound, Player } from '../types'

export const useMorseStore = defineStore('morse', () => {
  const inputText = ref('')
  const morseOutput = ref('')
  const decodedText = ref('')
  const wpm = ref(15)
  const frequency = ref(700)
  const volume = ref(0.6)
  const trainMode = ref<TrainMode>('charToCode')
  const history = ref<HistoryEntry[]>([])
  const quizChar = ref('')
  const userAnswer = ref('')
  const score = ref({ correct: 0, total: 0 })
  const isPlaying = ref(false)
  let audioCtx: AudioContext | null = null
  let currentOscillator: OscillatorNode | null = null

  const battle = ref<BattleState>({
    phase: 'setup',
    players: [
      { id: 1, name: '玩家 1', score: 0, totalAccuracy: 0, totalResponseTime: 0, roundsCompleted: 0 },
      { id: 2, name: '玩家 2', score: 0, totalAccuracy: 0, totalResponseTime: 0, roundsCompleted: 0 }
    ],
    currentRound: 0,
    totalRounds: 3,
    rounds: [],
    currentSender: 1,
    currentReceiver: 2,
    roundStartTime: 0,
    inputBuffer: ''
  })

  const keyPressed = ref(false)
  let keyDownTime = 0
  let keyUpTimer: ReturnType<typeof setTimeout> | null = null
  let spaceTimer: ReturnType<typeof setTimeout> | null = null

  const dotDuration = computed(() => 1200 / wpm.value)

  function getAudioCtx(): AudioContext {
    if (!audioCtx) audioCtx = new AudioContext()
    return audioCtx
  }

  function playTone(duration: number): Promise<void> {
    return new Promise(resolve => {
      const ctx = getAudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = frequency.value
      gain.gain.value = volume.value
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      currentOscillator = osc
      setTimeout(() => { osc.stop(); currentOscillator = null; resolve() }, duration)
    })
  }

  async function playMorse(morse: string) {
    isPlaying.value = true
    const dd = dotDuration.value
    for (const token of morse.split(' ')) {
      if (token === '/') { await sleep(dd * 7); continue }
      for (const sym of token) {
        await playTone(sym === '.' ? dd : dd * 3)
        await sleep(dd)
      }
      await sleep(dd * 2)
    }
    isPlaying.value = false
  }

  function sleep(ms: number): Promise<void> {
    return new Promise(r => setTimeout(r, ms))
  }

  function encode() {
    morseOutput.value = textToMorse(inputText.value)
  }

  function decode() {
    decodedText.value = morseToText(inputText.value)
  }

  function generateQuiz() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    quizChar.value = chars[Math.floor(Math.random() * chars.length)]
    userAnswer.value = ''
  }

  function checkAnswer() {
    const correct = userAnswer.value.trim() === MORSE_TABLE[quizChar.value]
    score.value.total++
    if (correct) score.value.correct++
    history.value.unshift({
      id: Date.now(), input: quizChar.value, output: userAnswer.value,
      correct, timestamp: Date.now()
    })
    generateQuiz()
  }

  function resetScore() {
    score.value = { correct: 0, total: 0 }
    history.value = []
  }

  function startTone() {
    const ctx = getAudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = frequency.value
    gain.gain.value = volume.value
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    currentOscillator = osc
  }

  function stopTone() {
    if (currentOscillator) {
      currentOscillator.stop()
      currentOscillator = null
    }
  }

  function keyDown() {
    if (keyPressed.value) return
    keyPressed.value = true
    keyDownTime = Date.now()
    startTone()
    if (keyUpTimer) clearTimeout(keyUpTimer)
    if (spaceTimer) clearTimeout(spaceTimer)
  }

  function keyUp() {
    if (!keyPressed.value) return
    keyPressed.value = false
    const duration = Date.now() - keyDownTime
    stopTone()
    const dd = dotDuration.value
    if (duration < dd * 2) {
      battle.value.inputBuffer += '.'
    } else {
      battle.value.inputBuffer += '-'
    }
    keyUpTimer = setTimeout(() => {
      battle.value.inputBuffer += ' '
    }, dd * 3)
    spaceTimer = setTimeout(() => {
      battle.value.inputBuffer += '/ '
    }, dd * 7)
  }

  function clearBattleInput() {
    battle.value.inputBuffer = ''
    if (keyUpTimer) clearTimeout(keyUpTimer)
    if (spaceTimer) clearTimeout(spaceTimer)
  }

  function initBattle(player1Name: string, player2Name: string, rounds: number) {
    battle.value = {
      phase: 'senderTurn',
      players: [
        { id: 1, name: player1Name || '玩家 1', score: 0, totalAccuracy: 0, totalResponseTime: 0, roundsCompleted: 0 },
        { id: 2, name: player2Name || '玩家 2', score: 0, totalAccuracy: 0, totalResponseTime: 0, roundsCompleted: 0 }
      ],
      currentRound: 1,
      totalRounds: rounds,
      rounds: [],
      currentSender: 1,
      currentReceiver: 2,
      roundStartTime: 0,
      inputBuffer: ''
    }
  }

  function setSenderText(text: string) {
    battle.value.roundStartTime = Date.now()
    battle.value.phase = 'receiverTurn'
    battle.value.inputBuffer = ''
  }

  function submitReceiverInput() {
    const responseTime = Date.now() - battle.value.roundStartTime
    const originalText = inputText.value.toUpperCase()
    const originalMorse = textToMorse(originalText)
    const receivedMorse = battle.value.inputBuffer.trim()
    const decodedText = morseToText(receivedMorse)
    const accuracy = calculateAccuracy(originalText, decodedText)

    const round: BattleRound = {
      id: Date.now(),
      senderId: battle.value.currentSender,
      receiverId: battle.value.currentReceiver,
      originalText,
      originalMorse,
      receivedMorse,
      decodedText,
      accuracy,
      responseTime,
      timestamp: Date.now()
    }

    battle.value.rounds.push(round)

    const receiver = battle.value.players.find(p => p.id === battle.value.currentReceiver)!
    receiver.totalAccuracy += accuracy
    receiver.totalResponseTime += responseTime
    receiver.roundsCompleted++
    receiver.score += Math.round(accuracy * 100)

    battle.value.phase = 'roundResult'
  }

  function calculateAccuracy(original: string, decoded: string): number {
    if (!original) return 0
    let matches = 0
    const maxLen = Math.max(original.length, decoded.length)
    for (let i = 0; i < maxLen; i++) {
      if (original[i] === decoded[i]) matches++
    }
    return matches / original.length
  }

  function nextRound() {
    if (battle.value.currentSender === 1) {
      battle.value.currentSender = 2
      battle.value.currentReceiver = 1
    } else {
      battle.value.currentSender = 1
      battle.value.currentReceiver = 2
      battle.value.currentRound++
    }

    if (battle.value.currentRound > battle.value.totalRounds) {
      battle.value.phase = 'battleResult'
    } else {
      battle.value.phase = 'senderTurn'
      battle.value.inputBuffer = ''
      inputText.value = ''
    }
  }

  function resetBattle() {
    battle.value.phase = 'setup'
    battle.value.currentRound = 0
    battle.value.rounds = []
    battle.value.inputBuffer = ''
    battle.value.players.forEach(p => {
      p.score = 0
      p.totalAccuracy = 0
      p.totalResponseTime = 0
      p.roundsCompleted = 0
    })
    inputText.value = ''
  }

  function getPlayerStats(playerId: number) {
    const player = battle.value.players.find(p => p.id === playerId)
    if (!player || player.roundsCompleted === 0) {
      return { accuracy: 0, avgResponseTime: 0, score: 0 }
    }
    return {
      accuracy: player.totalAccuracy / player.roundsCompleted,
      avgResponseTime: player.totalResponseTime / player.roundsCompleted,
      score: player.score
    }
  }

  function getWinner() {
    const p1 = getPlayerStats(1)
    const p2 = getPlayerStats(2)
    if (p1.score > p2.score) return battle.value.players[0]
    if (p2.score > p1.score) return battle.value.players[1]
    return null
  }

  return {
    inputText, morseOutput, decodedText, wpm, frequency, volume,
    trainMode, history, quizChar, userAnswer, score, isPlaying,
    dotDuration, encode, decode, playMorse, playTone,
    generateQuiz, checkAnswer, resetScore,
    battle, keyPressed, keyDown, keyUp, clearBattleInput,
    initBattle, setSenderText, submitReceiverInput, nextRound,
    resetBattle, getPlayerStats, getWinner, calculateAccuracy
  }
})
