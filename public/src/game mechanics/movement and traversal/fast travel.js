class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mapBg', 'assets/skies/grass.jpg');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Styled cartographic world map background
        this.add.image(400, 300, 'mapBg').setDisplaySize(800, 600).setTint(0x3a5a44);
        this.add.rectangle(400, 300, 740, 444, 0x0b1614, 0.45).setStrokeStyle(3, 0xd4a373, 0.85);

        //  Cartographic map grid & painted river / roads
        const mapGfx = this.add.graphics();
        mapGfx.lineStyle(1, 0xd4a373, 0.14);
        for (let x = 90; x <= 710; x += 62) mapGfx.lineBetween(x, 80, x, 520);
        for (let y = 120; y <= 490; y += 62) mapGfx.lineBetween(32, y, 768, y);

        //  Winding coastal river across map
        mapGfx.lineStyle(14, 0x1d4e89, 0.55);
        mapGfx.beginPath();
        mapGfx.moveTo(45, 310);
        mapGfx.lineTo(185, 330);
        mapGfx.lineTo(350, 260);
        mapGfx.lineTo(525, 315);
        mapGfx.lineTo(755, 255);
        mapGfx.strokePath();

        //  Discovered world waypoints + 1 locked undiscovered site
        this.nodes = [
            { name: 'Emerald Vale', x: 125, y: 420, discovered: true, km: 0 },
            { name: 'Sunken Spire', x: 255, y: 215, discovered: true, km: 210 },
            { name: 'Ironforge Keep', x: 425, y: 410, discovered: true, km: 430 },
            { name: 'Frostpeak', x: 585, y: 185, discovered: true, km: 640 },
            { name: 'Sunhaven', x: 685, y: 395, discovered: true, km: 820 },
            { name: '??? Undiscovered', x: 405, y: 185, discovered: false, km: 510 }
        ];

        //  Draw winding dashed roads connecting discovered locations
        mapGfx.lineStyle(2.5, 0xfef3c7, 0.42);
        for (let i = 0; i < 4; i++)
        {
            const a = this.nodes[i];
            const b = this.nodes[i + 1];
            const steps = 14;
            for (let s = 0; s < steps; s += 2)
            {
                const t1 = s / steps;
                const t2 = (s + 1) / steps;
                mapGfx.lineBetween(
                    Phaser.Math.Linear(a.x, b.x, t1),
                    Phaser.Math.Linear(a.y, b.y, t1),
                    Phaser.Math.Linear(a.x, b.x, t2),
                    Phaser.Math.Linear(a.y, b.y, t2)
                );
            }
        }

        //  Dynamic fast-travel arc graphic
        this.arcGfx = this.add.graphics().setDepth(6);

        //  Sparkle trail along the fast-travel flight arc
        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 15, max: 65 },
            scale: { start: 0.34, end: 0 },
            lifespan: 480,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        //  Interactive waypoint shrines
        for (let i = 0; i < this.nodes.length; i++)
        {
            const n = this.nodes[i];
            const ringColor = n.discovered ? 0xffd166 : 0x64748b;
            const ring = this.add.circle(n.x, n.y, 20, ringColor, n.discovered ? 0.24 : 0.14)
                .setStrokeStyle(2.5, ringColor)
                .setDepth(5)
                .setInteractive({ useHandCursor: true });

            if (n.discovered)
            {
                this.add.image(n.x, n.y, 'star').setScale(0.28).setDepth(5);
            }
            else
            {
                this.add.text(n.x, n.y, '?', {
                    fontFamily: 'Arial',
                    fontSize: '18px',
                    fontStyle: 'bold',
                    color: '#94a3b8'
                }).setOrigin(0.5).setDepth(5);
            }

            this.add.text(n.x, n.y + 30, n.discovered ? `[${i + 1}] ${n.name}` : n.name, {
                fontFamily: 'Arial',
                fontSize: '13px',
                fontStyle: 'bold',
                color: n.discovered ? '#fef3c7' : '#94a3b8',
                backgroundColor: '#0b1614cc',
                padding: { x: 6, y: 2 }
            }).setOrigin(0.5).setDepth(7);

            ring.on('pointerdown', () =>
            {
                this.manual = true;
                this.travelTo(i);
            });
            n.ring = ring;
        }

        //  Traveler token
        this.currentIdx = 0;
        this.traveler = this.add.image(this.nodes[0].x, this.nodes[0].y, 'orb').setScale(1.45).setDepth(9);
        this.travelState = null;
        this.lastArc = null;

        //  Header & HUD
        this.add.text(400, 28, 'Fast Travel', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1614',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(10);

        this.hudText = this.add.text(400, 68, 'LOCATION: Emerald Vale  |  Click any golden shrine to fast travel', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffd166',
            backgroundColor: '#0b1614dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 566, 'Click any discovered golden location (or press 1–5) to Fast Travel across the world map', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        //  Keyboard shortcuts 1-5
        this.input.keyboard.on('keydown', (ev) =>
        {
            const idx = Number(ev.key) - 1;
            if (idx >= 0 && idx < 5)
            {
                this.manual = true;
                this.travelTo(idx);
            }
        });

        //  Auto-demo: launch a dramatic cross-map fast-travel jump immediately so it's mid-arc at ~700ms!
        this.manual = false;
        this.demoRoute = [ 3, 4, 1, 0 ];
        this.demoStep = 0;
        this.demoWait = 0;
        this.travelTo(3);
    }

    travelTo (targetIdx)
    {
        const dest = this.nodes[targetIdx];
        if (!dest.discovered)
        {
            this.hudText.setText('LOCKED: Discover this location on foot before fast traveling!').setColor('#ff8a8a');
            this.tweens.add({
                targets: dest.ring,
                scale: 1.25,
                duration: 120,
                yoyo: true
            });
            return;
        }

        if (targetIdx === this.currentIdx)
        {
            return;
        }

        const from = this.nodes[this.currentIdx];
        const savedKm = Math.max(120, Math.round(Phaser.Math.Distance.Between(from.x, from.y, dest.x, dest.y) * 1.35));

        this.travelState = {
            from,
            dest,
            targetIdx,
            elapsed: 0,
            duration: 1550,
            savedKm
        };
        this.sparkles.explode(12, from.x, from.y);
        this.hudText.setText(`FAST TRAVELING: ${from.name} → ${dest.name} (SKIPPING ${savedKm} km)`).setColor('#66ffaa');
    }

    arcPoint (from, dest, t)
    {
        const x = Phaser.Math.Linear(from.x, dest.x, t);
        const y = Phaser.Math.Linear(from.y, dest.y, t) - Math.sin(t * Math.PI) * 95;
        return { x, y };
    }

    update (time, delta)
    {
        const g = this.arcGfx;
        g.clear();

        if (this.travelState)
        {
            const st = this.travelState;
            st.elapsed += delta;
            const rawT = Phaser.Math.Clamp(st.elapsed / st.duration, 0, 1);
            const eased = Phaser.Math.Easing.Cubic.InOut(rawT);

            //  Draw complete preview arc + glowing traveled portion
            g.lineStyle(2.5, 0xffd166, 0.32);
            g.beginPath();
            for (let i = 0; i <= 24; i++)
            {
                const p = this.arcPoint(st.from, st.dest, i / 24);
                if (i === 0) g.moveTo(p.x, p.y);
                else g.lineTo(p.x, p.y);
            }
            g.strokePath();

            g.lineStyle(4, 0x66ffaa, 0.95);
            g.beginPath();
            for (let i = 0; i <= 24; i++)
            {
                const f = (i / 24) * eased;
                const p = this.arcPoint(st.from, st.dest, f);
                if (i === 0) g.moveTo(p.x, p.y);
                else g.lineTo(p.x, p.y);
            }
            g.strokePath();

            const cur = this.arcPoint(st.from, st.dest, eased);
            this.traveler.setPosition(cur.x, cur.y);
            this.sparkles.emitParticleAt(cur.x, cur.y, 1);

            if (rawT >= 1)
            {
                this.currentIdx = st.targetIdx;
                this.sparkles.explode(16, st.dest.x, st.dest.y);
                this.hudText.setText(`ARRIVED: ${st.dest.name}  |  SKIPPED ${st.savedKm} km IN 1.5s!`).setColor('#ffd166');
                this.lastArc = { from: st.from, dest: st.dest, life: 1000, max: 1000 };
                this.travelState = null;
                this.demoWait = 0;
            }
        }
        else
        {
            if (this.lastArc)
            {
                this.lastArc.life -= delta;
                if (this.lastArc.life <= 0)
                {
                    this.lastArc = null;
                }
                else
                {
                    const a = (this.lastArc.life / this.lastArc.max) * 0.85;
                    g.lineStyle(3.5, 0x66ffaa, a);
                    g.beginPath();
                    for (let i = 0; i <= 24; i++)
                    {
                        const p = this.arcPoint(this.lastArc.from, this.lastArc.dest, i / 24);
                        if (i === 0) g.moveTo(p.x, p.y);
                        else g.lineTo(p.x, p.y);
                    }
                    g.strokePath();
                }
            }

            if (!this.manual)
            {
                this.demoWait += delta;
                if (this.demoWait >= 1100)
                {
                    this.demoWait = 0;
                    this.demoStep = (this.demoStep + 1) % this.demoRoute.length;
                    this.travelTo(this.demoRoute[this.demoStep]);
                }
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#13211a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
