export interface MorseSymbol {
  char: string
  code: string
}

export type TrainMode = 'charToCode' | 'codeToChar' | 'audioToChar' | 'typingToCode'

export interface HistoryEntry {
  id: number
  input: string
  output: string
  correct: boolean
  timestamp: number
}

export interface Player {
  id: number
  name: string
  score: number
  totalAccuracy: number
  totalResponseTime: number
  roundsCompleted: number
}

export interface BattleRound {
  id: number
  senderId: number
  receiverId: number
  originalText: string
  originalMorse: string
  receivedMorse: string
  decodedText: string
  accuracy: number
  responseTime: number
  timestamp: number
}

export type BattlePhase = 'setup' | 'senderTurn' | 'receiverTurn' | 'roundResult' | 'battleResult'

export interface BattleState {
  phase: BattlePhase
  players: [Player, Player]
  currentRound: number
  totalRounds: number
  rounds: BattleRound[]
  currentSender: number
  currentReceiver: number
  roundStartTime: number
  inputBuffer: string
}
