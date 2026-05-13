/**
 * 遊戲相關的型別定義
 */

export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAMEOVER = 'GAMEOVER',
  WON = 'WON'
}

export interface Point {
  x: number;
  y: number;
}

export interface Velocity {
  dx: number;
  dy: number;
}

export interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  isVisible: boolean;
  color: string;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface Ball {
  x: number;
  y: number;
  radius: number;
  velocity: Velocity;
  color: string;
}

export interface GameState {
  status: GameStatus;
  score: number;
  lives: number;
  paddle: Paddle;
  ball: Ball;
  bricks: Brick[];
}
