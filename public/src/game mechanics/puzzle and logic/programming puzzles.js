class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('bot', 'assets/sprites/shmup-ship2.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x1b2436);

        this.add.text(400, 28, 'Programming Puzzles', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Build an instruction queue on the left, then click RUN to watch your robot execute every command!', {
            fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        //  Left panel: Program instruction tape
        this.add.rectangle(152, 310, 248, 444, 0x0b1120, 0.94).setStrokeStyle(2, 0x38bdf8);
        this.add.text(152, 108, 'PROGRAM TAPE (MAX 8)', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        this.pcBar = this.add.rectangle(152, 144, 224, 30, 0x0ea5e9, 0.35)
            .setStrokeStyle(2, 0x38bdf8).setVisible(false).setDepth(4);

        this.slotTexts = [];
        for (let i = 0; i < 8; i++)
        {
            const y = 144 + i * 32;
            this.add.rectangle(152, y, 224, 28, 0x162033, 0.85).setStrokeStyle(1, 0x334155);
            const t = this.add.text(56, y, `${i + 1}.  ---`, {
                fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#e2e8f0'
            }).setOrigin(0, 0.5).setDepth(5);
            this.slotTexts.push(t);
        }

        //  Command buttons & execution controls
        this.makeBtn(92, 422, '+ MOVE', 0x0284c7, () => this.addCmd('MOVE'));
        this.makeBtn(210, 422, '+ RIGHT', 0x7c3aed, () => this.addCmd('RIGHT'));
        this.makeBtn(92, 458, '+ LEFT', 0x7c3aed, () => this.addCmd('LEFT'));
        this.makeBtn(210, 458, '+ GRAB', 0xd97706, () => this.addCmd('GRAB'));
        this.makeBtn(92, 500, 'RUN', 0x16a34a, () => { this.manual = true; this.runProgram(); });
        this.makeBtn(210, 500, 'CLEAR', 0x475569, () => { this.manual = true; this.program = []; this.resetBot(); this.renderTape(); });

        //  Right panel: 6x5 Factory Grid
        this.cols = 6;
        this.rows = 5;
        this.cell = 72;
        this.gx = 316;
        this.gy = 132;

        this.add.rectangle(this.gx + 216, this.gy + 180, 444, 372, 0x0b1120, 0.94).setStrokeStyle(3, 0x475569);
        this.add.grid(this.gx + 216, this.gy + 180, 432, 360, 72, 72, 0x131d31, 0.85, 0x263552, 0.9);

        this.statusText = this.add.text(this.gx + 216, 102, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0.5);

        this.obstacles = [ [ 2, 1 ], [ 2, 2 ], [ 1, 4 ], [ 3, 1 ] ];
        this.obsSet = new Set(this.obstacles.map(([ r, c ]) => `${r},${c}`));
        this.obstacles.forEach(([ r, c ]) =>
        {
            const { x, y } = this.cellPos(r, c);
            this.add.image(x, y, 'crate').setDisplaySize(54, 54).setTint(0x64748b).setDepth(5);
        });

        this.goal = { r: 3, c: 4 };
        const gp = this.cellPos(this.goal.r, this.goal.c);
        this.core = this.add.image(gp.x, gp.y, 'star').setScale(0.48).setDepth(6);
        this.tweens.add({ targets: this.core, scale: 0.56, duration: 700, yoyo: true, repeat: -1 });

        this.trailGfx = this.add.graphics().setDepth(4);
        this.bot = this.add.image(0, 0, 'bot').setScale(1.35).setDepth(9);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'blue' ],
            speed: { min: 50, max: 170 },
            scale: { start: 0.45, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(16);

        this.dirs = [ { dr: 0, dc: 1, ang: 0 }, { dr: 1, dc: 0, ang: 90 }, { dr: 0, dc: -1, ang: 180 }, { dr: -1, dc: 0, ang: 270 } ];
        this.manual = false;
        this.program = [ 'MOVE', 'MOVE', 'RIGHT', 'MOVE', 'MOVE', 'LEFT', 'MOVE', 'GRAB' ];
        this.pc = -1;
        this.running = false;
        this.trail = [];

        this.resetBot();
        this.renderTape();
        this.runProgram();
    }

    makeBtn (x, y, label, color, cb)
    {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#' + color.toString(16).padStart(6, '0'),
            padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(10);
        btn.on('pointerdown', cb);
        return btn;
    }

    cellPos (r, c)
    {
        return { x: this.gx + c * this.cell + 36, y: this.gy + r * this.cell + 36 };
    }

    addCmd (cmd)
    {
        this.manual = true;
        if (this.running || this.program.length >= 8) return;
        this.program.push(cmd);
        this.renderTape();
    }

    resetBot ()
    {
        this.time.removeAllEvents();
        this.running = false;
        this.pc = -1;
        this.botR = 1;
        this.botC = 1;
        this.botDir = 0;
        this.core.setVisible(true);
        const p = this.cellPos(this.botR, this.botC);
        this.bot.setPosition(p.x, p.y).setAngle(0);
        this.trail = [ { x: p.x, y: p.y } ];
        this.drawTrail();
        this.pcBar.setVisible(false);
        this.statusText.setText('READY — CLICK RUN TO EXECUTE').setColor('#38bdf8');
    }

    renderTape ()
    {
        for (let i = 0; i < 8; i++)
        {
            const cmd = this.program[i];
            this.slotTexts[i].setText(`${i + 1}.  ${cmd || '---'}`)
                .setColor(i === this.pc ? '#fde047' : cmd ? '#f1f5f9' : '#475569');
        }
        if (this.pc >= 0 && this.pc < 8)
        {
            this.pcBar.setPosition(152, 144 + this.pc * 32).setVisible(true);
        }
    }

    drawTrail ()
    {
        this.trailGfx.clear();
        if (this.trail.length < 2) return;
        this.trailGfx.lineStyle(4, 0x38bdf8, 0.75);
        this.trailGfx.beginPath();
        this.trailGfx.moveTo(this.trail[0].x, this.trail[0].y);
        for (let i = 1; i < this.trail.length; i++) this.trailGfx.lineTo(this.trail[i].x, this.trail[i].y);
        this.trailGfx.strokePath();
    }

    runProgram ()
    {
        this.resetBot();
        if (this.program.length === 0) return;
        this.running = true;
        this.statusText.setText('EXECUTING PROGRAM...').setColor('#fde047');

        this.time.addEvent({
            delay: 360,
            repeat: this.program.length - 1,
            callback: () =>
            {
                this.pc++;
                this.renderTape();
                const cmd = this.program[this.pc];

                if (cmd === 'MOVE')
                {
                    const d = this.dirs[this.botDir];
                    const nr = this.botR + d.dr;
                    const nc = this.botC + d.dc;
                    if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && !this.obsSet.has(`${nr},${nc}`))
                    {
                        this.botR = nr;
                        this.botC = nc;
                        const p = this.cellPos(nr, nc);
                        this.trail.push(p);
                        this.tweens.add({ targets: this.bot, x: p.x, y: p.y, duration: 240, ease: 'Quad.easeOut', onComplete: () => this.drawTrail() });
                    }
                    else
                    {
                        this.statusText.setText('COLLISION HALT!').setColor('#fb7185');
                    }
                }
                else if (cmd === 'RIGHT')
                {
                    this.botDir = (this.botDir + 1) % 4;
                    this.tweens.add({ targets: this.bot, angle: this.dirs[this.botDir].ang, duration: 200 });
                }
                else if (cmd === 'LEFT')
                {
                    this.botDir = (this.botDir + 3) % 4;
                    this.tweens.add({ targets: this.bot, angle: this.dirs[this.botDir].ang, duration: 200 });
                }
                else if (cmd === 'GRAB')
                {
                    if (this.botR === this.goal.r && this.botC === this.goal.c)
                    {
                        this.core.setVisible(false);
                        this.burst.explode(28, this.core.x, this.core.y);
                        this.statusText.setText('CORE COLLECTED — MISSION COMPLETE!').setColor('#4ade80');
                    }
                    else
                    {
                        this.statusText.setText('NOTHING TO GRAB HERE').setColor('#fb7185');
                    }
                }

                if (this.pc === this.program.length - 1)
                {
                    this.running = false;
                    if (!this.manual)
                    {
                        this.time.delayedCall(1200, () => { if (!this.manual) this.runProgram(); });
                    }
                }
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
