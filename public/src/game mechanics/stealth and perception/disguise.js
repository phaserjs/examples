class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Split facility: Public Zone (left) vs Restricted Zone (right)
        this.add.image(400, 300, 'bg').setTint(0x485a7a);
        this.add.rectangle(578, 305, 444, 460, 0x7f1d1d, 0.22).setDepth(1);
        this.add.rectangle(400, 518, 800, 170, 0x0f172a, 0.92).setDepth(1);
        this.add.rectangle(400, 434, 800, 4, 0x64748b).setDepth(2);

        //  Security checkpoint barrier at x = 342
        this.add.rectangle(342, 260, 10, 348, 0x475569).setStrokeStyle(2, 0xf87171).setDepth(2);
        this.add.text(171, 92, 'PUBLIC ZONE', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(4);
        this.add.text(572, 92, 'RESTRICTED ZONE — GUARDS ONLY', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold',
            color: '#f87171', backgroundColor: '#2a0c10cc', padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(4);

        //  Uniform Locker in Public Zone (clickable to swap disguise)
        const locker = this.add.image(175, 402, 'crate').setDepth(3).setInteractive({ useHandCursor: true });
        this.add.image(175, 342, 'monsters', 'guard').setScale(0.42).setAlpha(0.85).setDepth(3);
        this.add.text(175, 456, 'UNIFORM LOCKER', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5).setDepth(4);
        locker.on('pointerdown', () => { this.manual = true; this.toggleDisguise(); });

        this.vault = this.add.image(730, 396, 'diamond').setScale(1.45).setDepth(4);
        this.tweens.add({ targets: this.vault, y: 386, duration: 850, yoyo: true, repeat: -1 });
        this.fxGfx = this.add.graphics().setDepth(3);

        //  Security guards inside the restricted zone
        this.guards = [ { x: 495, y: 390 }, { x: 645, y: 390 } ];
        for (const g of this.guards)
        {
            g.sprite = this.add.image(g.x, g.y, 'monsters', 'guard').setScale(0.78).setFlipX(true).setDepth(5);
            g.badge = this.add.text(g.x, g.y - 62, '✓', {
                fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
                color: '#4ade80', stroke: '#070b14', strokeThickness: 5
            }).setOrigin(0.5).setDepth(10);
        }

        //  Player (swaps between assassin & guard uniform with cyan identity tag)
        this.player = this.add.image(392, 390, 'monsters', 'guard').setScale(0.76).setDepth(6);
        this.youTag = this.add.text(392, 322, '▼ YOU (DISGUISED)', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#071320e0', padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(11);

        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'blue', speed: { min: 45, max: 140 }, scale: { start: 0.4, end: 0 },
            lifespan: 450, blendMode: 'ADD', emitting: false
        }).setDepth(9);

        //  Header, status pill, Toggle Disguise button & footer
        this.add.text(400, 26, 'Disguise', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(24, 26, 'DISGUISED — BLENDING IN', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0b1220e0', padding: { x: 10, y: 5 }
        }).setOrigin(0, 0.5).setDepth(20);

        this.disguiseBtn = this.add.text(776, 26, 'Remove Uniform [E]', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#38bdf8', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });
        this.disguiseBtn.on('pointerdown', () => { this.manual = true; this.toggleDisguise(); });

        this.add.text(400, 572, 'Left / Right or A / D to cross checkpoint  |  Press E / SPACE or Click button to swap uniform', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');
        this.input.keyboard.on('keydown-E', () => { this.manual = true; this.toggleDisguise(); });
        this.input.keyboard.on('keydown-SPACE', () => { this.manual = true; this.toggleDisguise(); });

        this.disguised = true;
        this.swapRing = 0.7;
        this.manual = false;
        this.demoT = 1.45;
    }

    toggleDisguise (forceState)
    {
        this.disguised = forceState !== undefined ? forceState : !this.disguised;
        this.player.setFrame(this.disguised ? 'guard' : 'assassin');
        this.emitter.explode(14, this.player.x, this.player.y);
        this.swapRing = 1;
        this.disguiseBtn.setText(this.disguised ? 'Remove Uniform [E]' : 'Put On Uniform [E]');
        this.youTag.setText(this.disguised ? '▼ YOU (DISGUISED)' : '▼ YOU');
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
            this.player.x = Phaser.Math.Clamp(this.player.x + dir * 185 * dt, 70, 710);
            if (dir !== 0) this.player.setFlipX(dir < 0);
        }
        else
        {
            this.demoT = (this.demoT + dt) % 6.2;
            if (this.demoT > 0.25 && this.demoT < 4.5 && !this.disguised) this.toggleDisguise(true);
            else if (this.demoT >= 4.5 && this.disguised) this.toggleDisguise(false);

            const targetX = this.demoT < 4.5 ? Phaser.Math.Linear(225, 685, Phaser.Math.Clamp((this.demoT - 0.1) / 4.0, 0, 1)) : 225;
            this.player.setFlipX(targetX < this.player.x);
            this.player.x = Phaser.Math.Linear(this.player.x, targetX, dt * 6);
        }

        this.youTag.setPosition(this.player.x, this.player.y - 60);
        const inRestricted = this.player.x > 342;
        const trespassing = inRestricted && !this.disguised;

        //  Draw guard cones & disguise ring shimmer
        this.fxGfx.clear();
        for (const g of this.guards)
        {
            const col = trespassing ? 0xef4444 : (this.disguised ? 0x4ade80 : 0xfacc15);
            this.fxGfx.fillStyle(col, trespassing ? 0.32 : 0.18).slice(g.x, g.y - 4, 155, Math.PI - 0.3, Math.PI + 0.3, false)
                .fillPath().lineStyle(2, col, 0.78).strokePath();
            g.badge.setText(trespassing ? '!' : (this.disguised && inRestricted ? '✓' : ''));
            g.badge.setColor(trespassing ? '#f87171' : '#4ade80');
        }

        if (this.swapRing > 0)
        {
            this.swapRing = Math.max(0, this.swapRing - dt * 1.1);
            this.fxGfx.lineStyle(3, 0x38bdf8, this.swapRing).strokeCircle(this.player.x, this.player.y, 18 + (1 - this.swapRing) * 76);
        }

        if (trespassing)
        {
            this.statusText.setText('TRESPASSING! ALERT!').setColor('#f87171');
            this.player.setTint(0xff9999);
        }
        else
        {
            this.player.clearTint();
            this.statusText.setText(this.disguised ? 'DISGUISED — BLENDING IN' : 'UNDISGUISED — PUBLIC ZONE')
                .setColor(this.disguised ? '#4ade80' : '#facc15');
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
