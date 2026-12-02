class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky2.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky').setTint(0x64748b);

        //  Title
        this.add.text(400, 24, 'Guilds & Clans', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.themes = [
            { tag: '[SOL]', name: 'SOLARIS CLAN', color: 0xfbbf24, hex: '#fbbf24' },
            { tag: '[ICE]', name: 'FROSTGUARD', color: 0x38bdf8, hex: '#38bdf8' },
            { tag: '[CRN]', name: 'CRIMSON ORDER', color: 0xf43f5e, hex: '#fb7185' }
        ];
        this.themeIdx = 0;
        this.guildLevel = 7;
        this.goalXp = 740;
        this.goalMax = 1000;
        this.rallied = false;

        //  Shared Guild Goal Progress Header
        this.add.rectangle(400, 76, 680, 48, 0x0f172a, 0.92).setStrokeStyle(2, 0xfbbf24);
        this.goalTxt = this.add.text(90, 66, 'SHARED GUILD QUEST:  740 / 1000 XP', { font: 'bold 13px Arial', fill: '#fde047' });
        this.lvlTxt = this.add.text(710, 66, 'GUILD LVL 7  •  6 MEMBERS', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(1, 0);
        this.add.rectangle(400, 90, 620, 12, 0x1e293b);
        this.goalBar = this.add.rectangle(90, 90, 620 * 0.74, 12, 0xfbbf24).setOrigin(0, 0.5);

        //  Tether lines & Hexagonal Clan Crest Graphics
        this.tetherGfx = this.add.graphics();
        this.crestGfx = this.add.graphics();
        this.crestStar = this.add.image(400, 232, 'star').setScale(0.4);
        this.crestTitle = this.add.text(400, 274, 'SOLARIS CLAN', {
            font: 'bold 13px Arial',
            fill: '#0f172a'
        }).setOrigin(0.5);
        this.crestTag = this.add.text(400, 316, '[SOL] PERSISTENT GROUP', {
            font: 'bold 12px Arial',
            fill: '#fde047',
            backgroundColor: '#0f172a',
            padding: { x: 8, y: 2 }
        }).setOrigin(0.5);

        //  6 Persistent Guild Members orbiting & rallying around the Clan Crest
        const frames = [ 'hero-warrior', 'hero-mage', 'hero-ranger', 'swashbuckler', 'scout', 'guard' ];
        const names = [ 'Vex', 'Lyra', 'Kael', 'Mira', 'Orin', 'Tala' ];
        this.members = frames.map((frame, i) =>
        {
            const sprite = this.add.image(400, 300, 'monsters', frame).setScale(0.52);
            const label = this.add.text(400, 300, `[SOL] ${names[i]}`, {
                font: 'bold 12px Arial',
                fill: '#ffffff',
                backgroundColor: '#0f172a',
                padding: { x: 5, y: 2 }
            }).setOrigin(0.5);
            return { sprite, label, name: names[i], angle: (i / 6) * Math.PI * 2 };
        });

        this.orbs = [];
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red', 'white' ],
            speed: { min: 50, max: 180 },
            lifespan: 420,
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Guild Action Buttons
        const makeBtn = (x, label, color, cb) =>
        {
            const b = this.add.rectangle(x, 502, 214, 38, color, 0.94)
                .setStrokeStyle(2, 0xe2e8f0)
                .setInteractive({ useHandCursor: true });
            this.add.text(x, 502, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            b.on('pointerdown', cb);
        };
        makeBtn(168, 'CONTRIBUTE QUEST (+80)', 0xd97706, () => this.contribute(80));
        makeBtn(400, 'RALLY FORMATION', 0x2563eb, () =>
        {
            this.rallied = !this.rallied;
            this.sparks.explode(18, 400, 260);
        });
        makeBtn(632, 'CHANGE CLAN CREST', 0x475569, () => this.cycleTheme());

        this.drawCrest();
        this.orbitRadius = 250;
        this.pulseTimer = 0;

        //  Seed initial guild contribution pulse so activity shows immediately
        this.time.delayedCall(250, () => this.contribute(40));

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click CONTRIBUTE to Pool Member XP into Shared Guild Goals  |  Rally Formation or Swap Clan Banner', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    drawCrest ()
    {
        const th = this.themes[this.themeIdx];
        this.crestGfx.clear();
        const pts = [
            { x: 400, y: 174 },
            { x: 464, y: 204 },
            { x: 464, y: 274 },
            { x: 400, y: 304 },
            { x: 336, y: 274 },
            { x: 336, y: 204 }
        ];
        this.crestGfx.fillStyle(th.color, 0.95);
        this.crestGfx.fillPoints(pts, true);
        this.crestGfx.lineStyle(4, 0xffffff, 0.9);
        this.crestGfx.strokePoints(pts, true);

        this.crestTitle.setText(th.name);
        this.crestTag.setText(`${th.tag} PERSISTENT GROUP`).setColor(th.hex);
        this.goalBar.setFillStyle(th.color);
        for (const m of this.members)
        {
            m.label.setText(`${th.tag} ${m.name}`).setColor(th.hex);
        }
    }

    cycleTheme ()
    {
        this.themeIdx = (this.themeIdx + 1) % this.themes.length;
        this.drawCrest();
        this.sparks.explode(20, 400, 255);
    }

    contribute (amount)
    {
        const th = this.themes[this.themeIdx];
        for (const m of this.members)
        {
            const dot = this.add.circle(m.sprite.x, m.sprite.y, 6, th.color, 1);
            this.orbs.push({ obj: dot, sx: m.sprite.x, sy: m.sprite.y, prog: 0, add: amount / this.members.length });
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;
        const th = this.themes[this.themeIdx];

        const targetR = this.rallied ? 168 : 246 + Math.sin(t * 1.4) * 28;
        this.orbitRadius = Phaser.Math.Linear(this.orbitRadius, targetR, 4 * dt);

        this.tetherGfx.clear();
        this.tetherGfx.lineStyle(2, th.color, 0.35);

        for (const m of this.members)
        {
            m.angle += 0.32 * dt;
            const mx = 400 + Math.cos(m.angle) * this.orbitRadius;
            const my = 294 + Math.sin(m.angle) * (this.orbitRadius * 0.54);
            m.sprite.setPosition(mx, my).setDepth(my);
            m.label.setPosition(mx, my - 42).setDepth(my + 1);
            this.tetherGfx.lineBetween(mx, my, 400, 240);
        }

        //  Periodic automatic guild contribution
        this.pulseTimer += delta;
        if (this.pulseTimer > 2600)
        {
            this.pulseTimer = 0;
            this.contribute(30);
        }

        //  Fly member XP orbs into central clan crest
        for (let i = this.orbs.length - 1; i >= 0; i--)
        {
            const o = this.orbs[i];
            o.prog += dt * 1.9;
            o.obj.x = Phaser.Math.Linear(o.sx, 400, o.prog);
            o.obj.y = Phaser.Math.Linear(o.sy, 255, o.prog);
            if (o.prog >= 1)
            {
                this.goalXp += o.add;
                if (this.goalXp >= this.goalMax)
                {
                    this.goalXp -= this.goalMax;
                    this.guildLevel++;
                    this.sparks.explode(30, 400, 255);
                }
                this.goalBar.width = 620 * Phaser.Math.Clamp(this.goalXp / this.goalMax, 0, 1);
                this.goalTxt.setText(`SHARED GUILD QUEST:  ${Math.round(this.goalXp)} / ${this.goalMax} XP`);
                this.lvlTxt.setText(`GUILD LVL ${this.guildLevel}  •  6 MEMBERS`);
                o.obj.destroy();
                this.orbs.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
