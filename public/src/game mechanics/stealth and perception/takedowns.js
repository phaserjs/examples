class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Textured stealth corridor & seamless floor deck
        this.add.image(400, 300, 'bg').setTint(0x465878);
        this.add.rectangle(400, 518, 800, 170, 0x0d1422, 0.92).setDepth(1);
        this.add.rectangle(400, 434, 800, 4, 0x64748b).setDepth(2);
        this.add.image(76, 402, 'crate').setDepth(2);

        this.fxGfx = this.add.graphics().setDepth(3);

        //  Guard 1 starts sleeping (showing zZ result) & Guard 2 watches ahead
        this.guards = [ this.makeGuard(235, true), this.makeGuard(535, false) ];

        this.add.text(470, 456, 'BLIND SPOT', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0.5).setDepth(4);

        this.playerRing = this.add.ellipse(385, 428, 42, 14, 0x38bdf8, 0.28).setStrokeStyle(2, 0x38bdf8, 0.85).setDepth(5);
        this.player = this.add.image(385, 392, 'monsters', 'assassin').setScale(0.76).setDepth(6);

        this.promptText = this.add.text(535, 315, '[SPACE] TAKEDOWN', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#4ade80', padding: { x: 8, y: 4 }
        }).setOrigin(0.5).setDepth(12).setVisible(false);

        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'white', speed: { min: 55, max: 165 }, scale: { start: 0.42, end: 0 },
            lifespan: 360, blendMode: 'ADD', emitting: false
        }).setDepth(10);

        //  Header, status pill, Reset button & footer
        this.add.text(400, 26, 'Takedowns', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(24, 26, 'SNEAK INTO BLIND SPOT', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0b1220e0', padding: { x: 10, y: 5 }
        }).setOrigin(0, 0.5).setDepth(20);

        const resetBtn = this.add.text(776, 26, 'Reset Guards', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#334155', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });
        resetBtn.on('pointerdown', () => { this.manual = true; this.resetScene(false); });

        this.add.text(400, 572, 'Left / Right or A / D to creep behind guards  |  Press SPACE / E or Click guard for silent takedown', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');
        this.input.keyboard.on('keydown-SPACE', () => { this.manual = true; this.tryTakedown(); });
        this.input.keyboard.on('keydown-E', () => { this.manual = true; this.tryTakedown(); });

        this.manual = false;
        this.demoT = 0;
        this.activeTarget = null;
    }

    makeGuard (x, startDown)
    {
        const sprite = this.add.image(x, 392, 'monsters', 'guard').setScale(0.8).setDepth(5)
            .setInteractive({ useHandCursor: true });
        const zz = this.add.text(x + 14, 378, 'zZ', {
            fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold',
            color: '#93c5fd', stroke: '#070b14', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10).setVisible(false);
        const alert = this.add.text(x, 322, '!', {
            fontFamily: 'Arial', fontSize: '34px', fontStyle: 'bold',
            color: '#f87171', stroke: '#1f0909', strokeThickness: 6
        }).setOrigin(0.5).setDepth(11).setVisible(false);

        const g = { x, sprite, zz, alert, down: false };
        sprite.on('pointerdown', () => { this.manual = true; this.tryTakedown(); });
        if (startDown) this.knockOut(g, true);
        return g;
    }

    knockOut (g, instant)
    {
        g.down = true;
        g.alert.setVisible(false);
        g.sprite.setTint(0x94a3b8);
        g.zz.setVisible(true);
        if (instant) { g.sprite.setAngle(90).setPosition(g.x, 422); return; }
        this.emitter.explode(16, g.x, 386);
        this.tweens.add({ targets: g.sprite, angle: 90, y: 422, duration: 220, ease: 'Cubic.easeOut' });
    }

    resetScene (firstDown)
    {
        this.player.setPosition(firstDown ? 385 : 130, 392).setFlipX(false).clearTint();
        this.guards.forEach((g, idx) =>
        {
            g.down = false;
            g.sprite.setAngle(0).setPosition(g.x, 392).clearTint();
            g.zz.setVisible(false);
            g.alert.setVisible(false);
            if (firstDown && idx === 0) this.knockOut(g, true);
        });
    }

    tryTakedown ()
    {
        if (!this.activeTarget) return;
        const g = this.activeTarget;
        this.tweens.add({ targets: this.player, x: g.x - 36, duration: 130, ease: 'Power2' });
        this.knockOut(g, false);
        this.statusText.setText('SILENT TAKEDOWN — NEUTRALIZED!').setColor('#38bdf8');
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let dir = 0;
        if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1;
        else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;
        if (dir !== 0) this.manual = true;

        if (this.manual)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + dir * 165 * dt, 110, 745);
            if (dir !== 0) this.player.setFlipX(dir < 0);
        }
        else
        {
            this.demoT += dt;
            if (this.demoT < 1.35)
            {
                this.player.x = Phaser.Math.Linear(385, 466, Math.min(1, this.demoT / 0.85));
                this.player.setFlipX(false);
            }
            else if (!this.guards[1].down)
            {
                this.activeTarget = this.guards[1];
                this.tryTakedown();
            }
            else if (this.demoT > 3.6) { this.demoT = 0; this.resetScene(true); }
        }
        this.playerRing.setPosition(this.player.x, 428);

        //  Draw guard forward vision cones & rear blind-spot zones
        this.fxGfx.clear();
        this.activeTarget = null;
        let spotted = false;

        for (const g of this.guards)
        {
            if (g.down)
            {
                g.zz.setPosition(g.x + 14 + Math.sin(time * 0.004) * 5, 378 - ((time * 0.025) % 24));
                continue;
            }
            const inFront = this.player.x > g.x + 12 && this.player.x < g.x + 215;
            const inBlind = this.player.x >= g.x - 105 && this.player.x <= g.x - 24;
            if (inFront) spotted = true;
            if (inBlind) this.activeTarget = g;
            g.alert.setVisible(inFront);

            this.fxGfx.fillStyle(0x4ade80, inBlind ? 0.3 : 0.14).fillRect(g.x - 105, 344, 80, 90)
                .lineStyle(2, 0x4ade80, inBlind ? 0.95 : 0.45).strokeRect(g.x - 105, 344, 80, 90);

            const col = inFront ? 0xef4444 : 0xfacc15;
            this.fxGfx.fillStyle(col, inFront ? 0.34 : 0.24).slice(g.x + 10, g.sprite.y - 4, 215, -0.28, 0.28, false)
                .fillPath().lineStyle(2, col, 0.8).strokePath();
        }

        if (this.activeTarget)
        {
            this.promptText.setPosition(this.activeTarget.x, 314 + Math.sin(time * 0.01) * 4).setVisible(true);
            this.statusText.setText('IN BLIND SPOT — READY TO STRIKE').setColor('#4ade80');
        }
        else
        {
            this.promptText.setVisible(false);
            if (spotted) this.statusText.setText('SPOTTED! APPROACH FROM BEHIND').setColor('#f87171');
            else if (this.guards.every((g) => g.down)) this.statusText.setText('ALL GUARDS NEUTRALIZED (zZ)').setColor('#38bdf8');
            else this.statusText.setText('SNEAK BEHIND GUARD BLIND SPOT').setColor('#facc15');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
