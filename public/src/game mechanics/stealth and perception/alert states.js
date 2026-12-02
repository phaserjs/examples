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
        //  Tactical stealth room backdrop
        this.add.image(400, 300, 'bg').setTint(0x485a7a);
        this.add.rectangle(400, 368, 740, 330, 0x0f172a, 0.65).setStrokeStyle(2, 0x475569);
        this.add.rectangle(400, 452, 740, 3, 0x64748b);

        this.add.text(400, 26, 'Alert States', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        //  Clickable 4-stage stealth FSM pipeline
        this.states = [
            { name: 'CALM', color: 0x4ade80, hex: '#4ade80', icon: '...', desc: 'CALM — Guard patrols normally at ease' },
            { name: 'SUSPICIOUS', color: 0xfacc15, hex: '#facc15', icon: '?', desc: 'SUSPICIOUS — Movement spotted, awareness building...' },
            { name: 'ALERT', color: 0xf87171, hex: '#f87171', icon: '!', desc: 'ALERT — Hostile confirmed! Guard actively hunting!' },
            { name: 'COOLING', color: 0xfb923c, hex: '#fb923c', icon: '?..', desc: 'COOLING — Target lost, alert gauge decaying to calm' }
        ];

        this.pills = this.states.map((st, i) =>
        {
            const px = 148 + i * 168;
            if (i < 3) this.add.text(px + 84, 80, '→', { fontFamily: 'Arial', fontSize: '22px', color: '#94a3b8' }).setOrigin(0.5);
            const box = this.add.rectangle(px, 80, 138, 36, 0x1e293b)
                .setStrokeStyle(2, st.color, 0.45).setInteractive({ useHandCursor: true });
            this.add.text(px, 80, st.name, { fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: st.hex }).setOrigin(0.5);
            box.on('pointerdown', () => { this.manual = true; this.setState(i); });
            return box;
        });

        //  Awareness gauge bar
        this.add.text(155, 134, 'AWARENESS', { fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#cbd5e1' }).setOrigin(0, 0.5);
        this.add.rectangle(455, 134, 388, 18, 0x0b1220).setStrokeStyle(2, 0x64748b);
        this.meterFill = this.add.rectangle(263, 134, 10, 14, 0x4ade80).setOrigin(0, 0.5);
        this.stateDesc = this.add.text(400, 166, '', { fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#facc15' }).setOrigin(0.5);

        //  Arena actors: cover crate, sneaking assassin, and guard
        this.coneGfx = this.add.graphics().setDepth(2);
        this.add.image(210, 418, 'crate').setDepth(4);
        this.playerRing = this.add.ellipse(325, 444, 44, 14, 0x38bdf8, 0.25).setStrokeStyle(2, 0x38bdf8, 0.75).setDepth(4);
        this.player = this.add.image(325, 405, 'monsters', 'assassin').setScale(0.76).setDepth(5);
        this.guard = this.add.image(565, 405, 'monsters', 'guard').setScale(0.84).setFlipX(true).setDepth(5);
        this.guardIcon = this.add.text(565, 330, '?', {
            fontFamily: 'Arial', fontSize: '42px', fontStyle: 'bold',
            color: '#facc15', stroke: '#0b0f1a', strokeThickness: 7
        }).setOrigin(0.5).setDepth(10);

        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'red', speed: { min: 45, max: 130 }, scale: { start: 0.4, end: 0 },
            lifespan: 420, blendMode: 'ADD', emitting: false
        }).setDepth(9);

        this.add.text(400, 572, 'Arrows / A-D to peek out or hide behind crate  |  Click any Alert State pill above to test', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');
        this.manual = false;
        this.stateIdx = 1;
        this.awareness = 0.62;
        this.demoT = 1.6;
        this.applyVisuals();
    }

    setState (idx)
    {
        this.stateIdx = idx;
        this.awareness = [ 0.04, 0.55, 1.0, 0.65 ][idx];
        this.player.x = (idx === 1 || idx === 2) ? 335 : 155;
        this.player.setFlipX(idx === 0 || idx === 3);
        if (idx === 2) this.emitter.explode(14, this.guard.x, this.guard.y - 45);
        this.applyVisuals();
    }

    applyVisuals ()
    {
        const st = this.states[this.stateIdx];
        this.pills.forEach((box, i) =>
        {
            const active = i === this.stateIdx;
            box.setFillStyle(active ? this.states[i].color : 0x1e293b, active ? 0.28 : 0.9);
            box.setStrokeStyle(active ? 3 : 1.5, this.states[i].color, active ? 1 : 0.45);
        });
        this.guardIcon.setText(st.icon).setColor(st.hex);
        this.stateDesc.setText(st.desc).setColor(st.hex);
        this.meterFill.setFillStyle(st.color);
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
            this.player.x = Phaser.Math.Clamp(this.player.x + dir * 185 * dt, 105, 485);
            if (dir !== 0) this.player.setFlipX(dir < 0);
        }
        else
        {
            this.demoT = (this.demoT + dt) % 8.5;
            const exposed = this.demoT < 3.6;
            this.player.x = Phaser.Math.Linear(this.player.x, exposed ? 335 : 155, dt * 4);
            this.player.setFlipX(!exposed);
        }
        this.playerRing.setPosition(this.player.x, 444);

        const inSight = this.player.x > 228 && this.guard.x - this.player.x < 330;
        const prev = this.stateIdx;

        if (inSight)
        {
            this.awareness = Math.min(1, this.awareness + dt * 0.42);
            this.stateIdx = this.awareness >= 0.96 ? 2 : (this.awareness > 0.2 ? 1 : 0);
        }
        else
        {
            this.awareness = Math.max(0, this.awareness - dt * 0.26);
            this.stateIdx = this.awareness <= 0.04 ? 0 : (this.stateIdx >= 2 ? 3 : 1);
        }

        if (this.stateIdx !== prev)
        {
            if (this.stateIdx === 2) this.emitter.explode(14, this.guard.x, this.guard.y - 45);
            this.applyVisuals();
        }

        const targetX = this.stateIdx === 2 ? Math.max(430, this.player.x + 110) : 565;
        this.guard.x = Phaser.Math.Linear(this.guard.x, targetX, dt * (this.stateIdx === 2 ? 3 : 1.5));
        this.guardIcon.setPosition(this.guard.x, this.guard.y - 72 + Math.sin(time * 0.01) * 4);

        const st = this.states[this.stateIdx];
        this.meterFill.width = Math.max(6, this.awareness * 384);

        this.coneGfx.clear();
        this.coneGfx.fillStyle(st.color, this.stateIdx === 2 ? 0.3 : 0.22);
        this.coneGfx.slice(this.guard.x - 10, this.guard.y - 6, this.stateIdx === 2 ? 320 : 280, Math.PI - 0.34, Math.PI + 0.34, false);
        this.coneGfx.fillPath().lineStyle(2, st.color, 0.8).strokePath();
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
