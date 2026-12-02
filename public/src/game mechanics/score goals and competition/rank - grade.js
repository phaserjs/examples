class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Stylish diagonal accent stripe
        const gfx = this.add.graphics();
        gfx.fillStyle(0x38bdf8, 0.1);
        gfx.fillPoints([ { x: 460, y: 0 }, { x: 800, y: 0 }, { x: 640, y: 600 }, { x: 300, y: 600 } ], true);

        //  Title
        this.add.text(400, 26, 'Rank / Grade', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Stage Clear Card
        this.add.rectangle(400, 296, 740, 444, 0x0b1120, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.add.text(64, 96, 'STAGE CLEAR — MISSION RESULTS', {
            font: 'bold 18px Arial',
            fill: '#38bdf8'
        });

        //  Victorious Hero Portrait
        this.add.rectangle(132, 262, 134, 210, 0x1e293b, 0.85).setStrokeStyle(2, 0x475569);
        this.hero = this.add.image(132, 256, 'monsters', 'hero-warrior').setScale(0.58);
        this.add.text(132, 348, 'HERO', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        //  Interactive Performance Metric Bars (SPEED, STYLE, LOOT)
        this.metrics = [
            { label: 'SPEED', value: 94, color: 'track-aqua', hex: '#38bdf8' },
            { label: 'STYLE', value: 90, color: 'track-rainbow', hex: '#f472b6' },
            { label: 'LOOT', value: 88, color: 'track-green', hex: '#4ade80' }
        ];
        this.barObjects = [];

        this.metrics.forEach((m, i) =>
        {
            const y = 178 + i * 68;
            this.add.text(224, y - 22, m.label, { font: 'bold 14px Arial', fill: '#e2e8f0' });
            const valTxt = this.add.text(476, y - 22, `${m.value}%`, { font: 'bold 14px Arial', fill: m.hex }).setOrigin(1, 0);

            const track = this.add.image(350, y + 6, 'darkui', 'track-empty')
                .setDisplaySize(252, 20)
                .setInteractive({ useHandCursor: true });
            const fill = this.add.image(224, y + 6, 'darkui', m.color).setOrigin(0, 0.5).setDisplaySize(252 * (m.value / 100), 20);

            track.on('pointerdown', (p) =>
            {
                this.autoDemo = false;
                const pct = Phaser.Math.Clamp(Math.round(((p.x - 224) / 252) * 100), 5, 100);
                m.value = pct;
                this.refreshGrade(true);
            });

            this.barObjects.push({ valTxt, fill });
        });

        this.avgText = this.add.text(350, 386, 'OVERALL SCORE: 91 / 100', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Right side: Giant Ornate Grade Stamp
        this.stampRing = this.add.circle(626, 246, 94, 0x0f172a, 0.95).setStrokeStyle(6, 0xfde047);
        this.gradeLetter = this.add.text(626, 242, 'S', {
            font: 'bold 118px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 8
        }).setOrigin(0.5);
        this.gradeTitle = this.add.text(626, 368, 'S — STYLISH!', {
            font: 'bold 20px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Grade Threshold Preset Buttons
        this.grades = [
            { letter: 'D', min: 0, title: 'D — ROOKIE', hex: '#94a3b8', int: 0x94a3b8, preset: [ 28, 35, 30 ] },
            { letter: 'C', min: 45, title: 'C — CLEAR', hex: '#e2e8f0', int: 0xe2e8f0, preset: [ 52, 55, 50 ] },
            { letter: 'B', min: 65, title: 'B — SOLID', hex: '#38bdf8', int: 0x38bdf8, preset: [ 72, 74, 68 ] },
            { letter: 'A', min: 80, title: 'A — ACE!', hex: '#4ade80', int: 0x4ade80, preset: [ 86, 84, 85 ] },
            { letter: 'S', min: 90, title: 'S — STYLISH!', hex: '#fde047', int: 0xfde047, preset: [ 96, 94, 92 ] }
        ];

        this.add.text(102, 466, 'TEST GRADE:', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.presetBtns = [];
        this.grades.forEach((g, idx) =>
        {
            const bx = 216 + idx * 112;
            const bg = this.add.rectangle(bx, 466, 94, 38, 0x1e293b)
                .setStrokeStyle(2, g.int)
                .setInteractive({ useHandCursor: true });
            const lbl = this.add.text(bx, 466, `RANK ${g.letter}`, { font: 'bold 14px Arial', fill: g.hex }).setOrigin(0.5);
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.applyPreset(idx);
            });
            this.presetBtns.push({ bg, lbl });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue' ],
            speed: { min: 90, max: 240 },
            lifespan: 650,
            scale: { start: 0.44, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.autoDemo = true;
        this.demoIdx = 4; //  Start on dramatic S rank for initial thumbnail
        this.demoTimer = 0;
        this.applyPreset(4);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Metric Bar to Adjust Performance  |  Click RANK D–S Presets to Stamp Grade', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    applyPreset (idx)
    {
        const preset = this.grades[idx].preset;
        for (let i = 0; i < 3; i++)
        {
            this.metrics[i].value = preset[i];
        }
        this.refreshGrade(true);
    }

    refreshGrade (stampEffect)
    {
        let sum = 0;
        this.metrics.forEach((m, i) =>
        {
            sum += m.value;
            this.barObjects[i].valTxt.setText(`${m.value}%`);
            this.barObjects[i].fill.setDisplaySize(Math.max(4, 252 * (m.value / 100)), 20);
        });

        const avg = Math.round(sum / 3);
        this.avgText.setText(`OVERALL SCORE: ${avg} / 100`);

        let grade = this.grades[0];
        let gradeIdx = 0;
        for (let i = 0; i < this.grades.length; i++)
        {
            if (avg >= this.grades[i].min)
            {
                grade = this.grades[i];
                gradeIdx = i;
            }
        }

        this.gradeLetter.setText(grade.letter).setColor(grade.hex);
        this.gradeTitle.setText(grade.title).setColor(grade.hex);
        this.stampRing.setStrokeStyle(6, grade.int);

        for (let i = 0; i < this.presetBtns.length; i++)
        {
            this.presetBtns[i].bg.setFillStyle(i === gradeIdx ? 0x334155 : 0x1e293b);
        }

        if (stampEffect)
        {
            this.tweens.add({
                targets: [ this.gradeLetter, this.stampRing ],
                scale: { from: 1.45, to: 1 },
                duration: 280,
                ease: 'Back.easeOut'
            });
            if (gradeIdx >= 3)
            {
                this.sparks.explode(22, 626, 246);
            }
        }
    }

    update (time, delta)
    {
        this.hero.y = 256 + Math.sin(time * 0.004) * 5;

        if (!this.autoDemo)
        {
            return;
        }

        this.demoTimer += delta;
        if (this.demoTimer >= 1600)
        {
            this.demoTimer = 0;
            this.demoIdx = (this.demoIdx + 1) % this.grades.length;
            this.applyPreset(this.demoIdx);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
