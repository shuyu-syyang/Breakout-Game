import { 
  GAME_WIDTH, 
  GAME_HEIGHT, 
  PADDLE_WIDTH, 
  PADDLE_HEIGHT, 
  PADDLE_BOTTOM_MARGIN, 
  BALL_RADIUS, 
  INITIAL_BALL_SPEED, 
  BRICK_ROWS, 
  BRICK_COLS, 
  BRICK_PADDING, 
  BRICK_OFFSET_TOP, 
  BRICK_OFFSET_LEFT, 
  BRICK_HEIGHT, 
  COLORS 
} from './constants';
import { GameState, GameStatus, Ball, Paddle, Brick } from './types';

/**
 * 遊戲引擎類別：負責邏輯運算與繪圖
 */
export class GameEngine {
  private state: GameState;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D context');
    this.ctx = context;
    this.state = this.getInitialState();
  }

  private getInitialState(): GameState {
    const paddle: Paddle = {
      x: (GAME_WIDTH - PADDLE_WIDTH) / 2,
      y: GAME_HEIGHT - PADDLE_HEIGHT - PADDLE_BOTTOM_MARGIN,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      color: COLORS.PADDLE
    };

    const ball: Ball = {
      x: GAME_WIDTH / 2,
      y: paddle.y - BALL_RADIUS,
      radius: BALL_RADIUS,
      velocity: { dx: INITIAL_BALL_SPEED, dy: -INITIAL_BALL_SPEED },
      color: COLORS.BALL
    };

    const bricks: Brick[] = [];
    const brickWidth = (GAME_WIDTH - (BRICK_OFFSET_LEFT * 2) - ((BRICK_COLS - 1) * BRICK_PADDING)) / BRICK_COLS;

    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const brickX = c * (brickWidth + BRICK_PADDING) + BRICK_OFFSET_LEFT;
        const brickY = r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP;
        bricks.push({
          x: brickX,
          y: brickY,
          width: brickWidth,
          height: BRICK_HEIGHT,
          isVisible: true,
          color: COLORS.BRICKS[r % COLORS.BRICKS.length]
        });
      }
    }

    return {
      status: GameStatus.START,
      score: 0,
      lives: 3,
      paddle,
      ball,
      bricks
    };
  }

  public reset() {
    this.state = this.getInitialState();
  }

  public setStatus(status: GameStatus) {
    this.state.status = status;
  }

  public getGameState(): GameState {
    return { ...this.state };
  }

  public update(input: { paddleX?: number }) {
    if (this.state.status !== GameStatus.PLAYING) return;

    // 更新擋板位置
    if (input.paddleX !== undefined) {
      this.state.paddle.x = Math.max(0, Math.min(GAME_WIDTH - this.state.paddle.width, input.paddleX));
    }

    const { ball, paddle, bricks } = this.state;

    // 移動球
    ball.x += ball.velocity.dx;
    ball.y += ball.velocity.dy;

    // 碰撞邊界
    if (ball.x + ball.radius > GAME_WIDTH || ball.x - ball.radius < 0) {
      ball.velocity.dx = -ball.velocity.dx;
    }
    if (ball.y - ball.radius < 0) {
      ball.velocity.dy = -ball.velocity.dy;
    }

    // 掉落底部
    if (ball.y + ball.radius > GAME_HEIGHT) {
      this.state.lives -= 1;
      if (this.state.lives <= 0) {
        this.state.status = GameStatus.GAMEOVER;
      } else {
        // 重置球與擋板位置
        ball.x = paddle.x + paddle.width / 2;
        ball.y = paddle.y - ball.radius;
        ball.velocity.dy = -INITIAL_BALL_SPEED; // 向上彈
        // 隨機一點 dx 以增加樂趣
        ball.velocity.dx = (Math.random() > 0.5 ? 1 : -1) * INITIAL_BALL_SPEED;
      }
    }

    // 擋板碰撞
    if (
      ball.y + ball.radius > paddle.y &&
      ball.y - ball.radius < paddle.y + paddle.height &&
      ball.x > paddle.x &&
      ball.x < paddle.x + paddle.width
    ) {
      // 根據擊中擋板的位置調整反彈角度
      const hitPos = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
      ball.velocity.dy = -Math.abs(ball.velocity.dy); 
      ball.velocity.dx = hitPos * INITIAL_BALL_SPEED * 1.5;
    }

    // 磚塊碰撞
    let allCleared = true;
    for (const brick of bricks) {
      if (brick.isVisible) {
        allCleared = false;
        
        // 簡單但有效的圓形與矩形碰撞檢測
        const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
        const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
        
        const distanceX = ball.x - closestX;
        const distanceY = ball.y - closestY;
        const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);

        if (distanceSquared < (ball.radius * ball.radius)) {
          // 發生碰撞，決定反彈方向
          const overlapX = ball.radius - Math.abs(distanceX);
          const overlapY = ball.radius - Math.abs(distanceY);

          if (overlapX < overlapY && distanceX !== 0) {
            // 從側面撞擊
            ball.velocity.dx = -ball.velocity.dx;
            ball.x += (distanceX > 0 ? overlapX : -overlapX);
          } else {
            // 從頂部或底部撞擊
            ball.velocity.dy = -ball.velocity.dy;
            ball.y += (distanceY > 0 ? overlapY : -overlapY);
          }
          
          brick.isVisible = false;
          
          // 根據顏色(行)決定分數
          const colorIndex = COLORS.BRICKS.indexOf(brick.color);
          const brickScore = (COLORS.BRICKS.length - colorIndex) * 10;
          this.state.score += brickScore;
          
          break; // 每幀只處理一個磚塊碰撞，避免球穿透
        }
      }
    }

    if (allCleared) {
      this.state.status = GameStatus.WON;
    }
  }

  public render() {
    this.ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 繪製背景 (保持深色)
    this.ctx.fillStyle = COLORS.BACKGROUND;
    this.ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 繪製磚塊
    this.state.bricks.forEach(brick => {
      if (brick.isVisible) {
        this.ctx.beginPath();
        this.ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 4);
        this.ctx.fillStyle = brick.color;
        this.ctx.fill();
        this.ctx.closePath();
      }
    });

    // 繪製擋板 (加上霓虹發光)
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.shadowBlur = 15;
    this.ctx.shadowColor = this.state.paddle.color;
    this.ctx.roundRect(
      this.state.paddle.x, 
      this.state.paddle.y, 
      this.state.paddle.width, 
      this.state.paddle.height,
      8
    );
    this.ctx.fillStyle = this.state.paddle.color;
    this.ctx.fill();
    this.ctx.closePath();
    this.ctx.restore();

    // 繪製球 (加上霓虹發光)
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.shadowBlur = 15;
    this.ctx.shadowColor = this.state.ball.color;
    this.ctx.arc(this.state.ball.x, this.state.ball.y, this.state.ball.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = this.state.ball.color;
    this.ctx.fill();
    this.ctx.closePath();
    this.ctx.restore();
  }
}
