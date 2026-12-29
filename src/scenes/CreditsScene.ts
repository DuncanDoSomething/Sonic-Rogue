import Phaser from 'phaser';
import { CREDITS } from '../data/credits';
import { BACK, keyBar } from './keyBar';

const W = 480;
const H = 270;
const FONT = '"Press Start 2P", monospace';

/** Credits-overlay: rolt langzaam omhoog, X/Esc of klik om te sluiten. Pijltjes scrollen. */
export class CreditsScene extends Phaser.Scene {
  private from = '';
  private list!: Phaser.GameObjects.Container;
  private listH = 0;

  constructor() { super('Credits'); }

  init(data: { from: string }) { this.from = data.from; }

  create() {
    this.add.rectangle(0, 0, W, H, 0x05060c, 1).setOrigin(0).setInteractive();
    this.list = this.add.container(0, H);
    let y = 0;
    for (const [text, kind] of CREDITS) {
      if (text) {
        const color = kind === 'title' ? '#ffd23a' : kind === 'head' ? '#f2c230' : kind === 'warn' ? '#e8443a' : '#ffffff';
        const t = this.add.text(W / 2, y, text, { fontFamily: FONT, fontSize: kind === 'title' ? '16px' : '8px', color }).setOrigin(0.5, 0);
        if (kind === 'head') t.setShadow(1, 1, '#000', 0);
        this.list.add(t);
        y += kind === 'title' ? 24 : 14;
      } else {
        y += 10;
      }
    }
    this.listH = y;
    // zachte rand boven en onder
    const fade = this.add.graphics();
    for (let i = 0; i < 20; i++) {
      fade.fillStyle(0x05060c, 1 - i / 20).fillRect(0, i, W, 1).fillRect(0, H - 1 - i, W, 1);
    }
    keyBar(this, W - 8, H - 20, [{ ...BACK, act: () => this.close() }], { align: 'right', up: 14, down: 10 });

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['x', 'escape', 'backspace', 'z', 'enter'].includes(k)) this.close();
      else if (['arrowup', 'w'].includes(k)) this.list.y = Math.min(H, this.list.y + 20);
      else if (['arrowdown', 's'].includes(k)) this.list.y = Math.max(-this.listH, this.list.y - 20);
    });
    // slepen of met het wieltje scrollen
    const scroll = (d: number) => { this.list.y = Phaser.Math.Clamp(this.list.y + d, -this.listH, H); };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) scroll(p.worldY - p.prevPosition.y); });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => scroll(-dy * 0.3));
  }

  update(_t: number, dt: number) {
    if (!this.input.activePointer.isDown) this.list.y -= dt * 0.025;
    if (this.list.y < -this.listH) this.list.y = H;
  }

  private close() {
    this.input.keyboard!.removeAllListeners();
    this.input.removeAllListeners();
    this.scene.resume(this.from);
    this.scene.stop();
  }
}
