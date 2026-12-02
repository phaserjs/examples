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
        //  Textured stone corridor & seamless floor deck
        this.add.image(400, 300, 'bg').setTint(0x4e6082);
        this.add.rectangle(400, 514, 800, 180, 0x111827, 0.88).setDepth(1);
        this.add.rectangle(400, 424, 800, 4, 0x64748b).setDepth(2);
        this.add.image(72, 392, 'crate').setDepth(2);
        this.add.image(730, 392, 'crate').setDepth(2);

        this.waveGfx = this.add.graphics().setDepth(3);

        //  Sneaking / running assassin and listening guard
        this.playerRing = this.add.ellipse(245, 418, 44, 14, 0x38bdf8, 0.25).setStrokeStyle(2, 0x38bdf8, 0.75).setDepth(4);
        this.player = this.add.image(245, 380, 'monsters', 'assassin').setScale(0.76).setDepth(5);
        this.guard = this.add.image(545, 384, 'monsters', 'guard').setScale(0.8).setDepth(5);
        this.guardHomeX = 545;
        this.guardAlert = this.add.text(545, 318, '?!', {
            fontFamily: 'Arial', fontSize: '32px', fontStyle: 'bold',
            color: '#f87171', stroke: '#1c0a0a', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10).setVisible(false);

        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'yellow', speed: { min: 35, max: 110 }, scale: { start: 0.35, end: 0 },
            lifespan: 380, blendMode: 'ADD', emitting: false
        }).setDepth(8);

        //  Header, Noise Meter & interactive Sneak/Run toggle
        this.add.text(400, 26, 'Noise Detection', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.modeLabel = this.add.text(28, 70, 'RUNNING  •  LOUD FOOTSTEPS', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#facc15'
        }).setDepth(20);
        this.add.rectangle(160, 102, 264, 16, 0x0f172a).setStrokeStyle(2, 0x64748b).setDepth(19);
        this.noiseFill = this.add.rectangle(30, 102, 180, 12, 0xfacc15).setOrigin(0, 0.5).setDepth(20);

        this.modeBtn = this.add.text(772, 78, 'Mode: RUN (Loud)', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#facc15', padding: { x: 12, y: 7 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        this.modeBtn.on('pointerdown', (ptr, lx, ly, evt) =>
        {
            evt.stopPropagation();
            this.manual = true;
            this.loudMode = !this.loudMode;
            this.syncModeButton();
        });

        this.add.text(400, 572, 'Arrows / A-D to move  |  Hold SHIFT or Toggle Mode to Run  |  Click floor to emit noise', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,SHIFT');
        this.rings = [];
        this.manual = false;
        this.loudMode = true;
        this.demoT = 0;
        this.stepTimer = 0;
        this.noiseLevel = 0.85;
        this.investigateX = 245;
        this.investigateTimer = 0;

        //  Seed active golden sound rings so the guard reacts right away
        this.emitSound(245, 420, 340, 0xfacc15, 110);
        this.emitSound(245, 420, 340, 0xfacc15, 225);

        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 120 || ptr.y > 545) return;
            this.manual = true;
            const sy = Math.min(ptr.y, 422);
            this.emitSound(ptr.x, sy, 350, 0xf87171, 8);
            this.emitter.explode(10, ptr.x, sy);
            this.noiseLevel = 1;
        });
    }

    syncModeButton ()
    {
        this.modeBtn.setText(this.loudMode ? 'Mode: RUN (Loud)' : 'Mode: SNEAK (Quiet)');
        this.modeBtn.setBackgroundColor(this.loudMode ? '#facc15' : '#38bdf8');
    }

    emitSound (x, y, maxR, color, startR)
    {
        this.rings.push({ x, y, r: startR || 8, maxR, color, alerted: false });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let dir = 0;
        if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1;
        else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;
        if (dir !== 0) this.manual = true;

        let isLoud = this.loudMode || this.keys.SHIFT.isDown;
        if (!this.manual)
        {
            this.demoT = (this.demoT + dt) % 6;
            isLoud = this.demoT < 2.6;
            this.loudMode = isLoud;
            this.syncModeButton();
            dir = this.demoT < 2.6 ? 1 : (this.demoT < 4.4 ? -1 : 1);
            if (this.player.x > 395) dir = -1;
            if (this.player.x < 150) dir = 1;
        }

        if (dir !== 0)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + dir * (isLoud ? 155 : 70) * dt, 125, 675);
            this.player.setFlipX(dir < 0);
            this.player.y = 380 - Math.abs(Math.sin(time * (isLoud ? 0.015 : 0.007))) * (isLoud ? 10 : 3);

            this.stepTimer += dt;
            if (this.stepTimer >= (isLoud ? 0.28 : 0.52))
            {
                this.stepTimer = 0;
                this.emitSound(this.player.x, 420, isLoud ? 340 : 68, isLoud ? 0xfacc15 : 0x38bdf8, 8);
                this.noiseLevel = Math.max(this.noiseLevel, isLoud ? 0.92 : 0.22);
            }
        }
        else { this.player.y = 380; }
        this.playerRing.setPosition(this.player.x, 418);

        //  Expand sound ripples & trigger guard hearing when a ring reaches them
        this.waveGfx.clear();
        for (let i = this.rings.length - 1; i >= 0; i--)
        {
            const ring = this.rings[i];
            ring.r += 240 * dt;
            const alpha = Phaser.Math.Clamp(1 - ring.r / ring.maxR, 0, 1);

            if (!ring.alerted && Math.hypot(this.guard.x - ring.x, 405 - ring.y) <= ring.r)
            {
                ring.alerted = true;
                this.investigateX = Phaser.Math.Clamp(ring.x, 180, 675);
                this.investigateTimer = 2.0;
            }
            if (alpha <= 0) { this.rings.splice(i, 1); continue; }

            this.waveGfx.lineStyle(3, ring.color, alpha * 0.92).strokeCircle(ring.x, ring.y, ring.r);
            this.waveGfx.fillStyle(ring.color, alpha * 0.06).fillCircle(ring.x, ring.y, ring.r);
        }

        //  Guard turns toward sound with ?! and investigates, then returns to post
        if (this.investigateTimer > 0)
        {
            this.investigateTimer -= dt;
            const dx = this.investigateX - this.guard.x;
            this.guard.setFlipX(dx < 0);
            if (Math.abs(dx) > 52) this.guard.x += Math.sign(dx) * 90 * dt;
            this.guardAlert.setPosition(this.guard.x, this.guard.y - 64).setVisible(true);
        }
        else
        {
            this.guardAlert.setVisible(false);
            const dx = this.guardHomeX - this.guard.x;
            if (Math.abs(dx) > 4) { this.guard.x += Math.sign(dx) * 65 * dt; this.guard.setFlipX(dx < 0); }
            else { this.guard.setFlipX(false); }
        }

        this.noiseLevel = Math.max(0.06, this.noiseLevel - dt * 0.42);
        const col = this.noiseLevel > 0.55 ? 0xf87171 : (this.noiseLevel > 0.3 ? 0xfacc15 : 0x38bdf8);
        this.noiseFill.setFillStyle(col).width = Math.max(6, this.noiseLevel * 260);
        this.modeLabel.setText(isLoud ? 'RUNNING  •  LOUD FOOTSTEPS' : 'SNEAKING  •  QUIET STEPS')
            .setColor(isLoud ? '#facc15' : '#38bdf8');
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
