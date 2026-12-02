class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('firstaid', 'assets/sprites/firstaid.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.grid(400, 300, 800, 600, 40, 40, 0x162032, 1, 0x334155, 0.35);
        this.add.rectangle(400, 540, 800, 120, 0x0f172a, 0.96);

        this.add.text(400, 26, 'Staff & Facilities', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top status HUD
        this.add.rectangle(400, 74, 720, 40, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.image(68, 74, 'match3', 'Match3_Icon_28').setDisplaySize(24, 24);
        this.hudText = this.add.text(88, 74, '', { font: 'bold 15px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);

        //  Corridor labels
        this.add.text(145, 114, 'PATIENT QUEUE (SICK)', { font: 'bold 12px Arial', fill: '#fca5a5' }).setOrigin(0.5);
        this.add.text(400, 114, 'CLINIC FACILITIES', { font: 'bold 12px Arial', fill: '#7dd3fc' }).setOrigin(0.5);
        this.add.text(655, 114, 'DISCHARGED (CURED)', { font: 'bold 12px Arial', fill: '#86efac' }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white' ],
            lifespan: 420,
            speed: { min: 45, max: 130 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        //  3 Clinic bays in center column
        this.rooms = [ 180, 296, 412 ].map((ry, i) =>
        {
            const bg = this.add.rectangle(400, ry, 236, 96, 0x1e293b, 0.92)
                .setStrokeStyle(2, 0x64748b)
                .setInteractive({ useHandCursor: true });
            const title = this.add.text(400, ry - 37, `CLINIC #${i + 1}`, {
                font: 'bold 12px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);
            const cross = this.add.image(312, ry + 4, 'firstaid').setScale(0.9).setVisible(false);
            const doctor = this.add.image(474, ry + 4, 'monsters', 'hero-mage').setScale(0.42).setVisible(false);
            const barBg = this.add.rectangle(400, ry + 38, 178, 10, 0x0f172a).setVisible(false);
            const barFill = this.add.rectangle(312, ry + 38, 0, 6, 0x22c55e).setOrigin(0, 0.5).setVisible(false);
            const note = this.add.text(416, ry + 6, '', { font: 'bold 12px Arial', fill: '#94a3b8' }).setOrigin(0.5);

            const room = {
                idx: i, x: 400, y: ry,
                built: i < 2,
                staffed: i === 0,
                patient: null,
                progress: 0,
                bg, title, cross, doctor, barBg, barFill, note
            };

            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                if (!room.built)
                {
                    this.buildRoom(room);
                }
                else if (!room.staffed)
                {
                    this.hireDoctor(room);
                }
            });

            return room;
        });

        this.cash = 140;
        this.cured = 4;
        this.patients = [];
        this.spawnTimer = 0;
        this.autoDemo = true;
        this.demoTimer = 0;

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Pre-seed active treatment, waiting queue & cured exit so flow is immediately readable
        const activeP = this.createPatient(392, 187, 'treating');
        activeP.room = this.rooms[0];
        this.rooms[0].patient = activeP;
        this.rooms[0].progress = 0.25;
        this.rooms[0].barFill.width = 0.25 * 176;

        this.createPatient(246, 200, 'queue');
        this.createPatient(196, 290, 'queue');
        this.createPatient(146, 370, 'queue');

        const curedP = this.createPatient(615, 192, 'leaving');
        curedP.sprite.setTint(0x4ade80);
        curedP.sprite.anims.play('dude-right', true);
        curedP.badge.setTexture('match3', 'Match3_Icon_32').setDisplaySize(20, 20);

        //  Interactive management controls
        const hireBtn = this.add.rectangle(195, 514, 192, 42, 0x0284c7)
            .setStrokeStyle(2, 0x7dd3fc)
            .setInteractive({ useHandCursor: true });
        this.add.text(195, 514, '+ HIRE DOCTOR ($60)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        hireBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            const r = this.rooms.find((rm) => rm.built && !rm.staffed);
            if (r) this.hireDoctor(r);
        });

        const buildBtn = this.add.rectangle(410, 514, 196, 42, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(410, 514, '+ BUILD CLINIC ($80)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        buildBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            const r = this.rooms.find((rm) => !rm.built);
            if (r) this.buildRoom(r);
        });

        const waveBtn = this.add.rectangle(620, 514, 178, 42, 0xd97706)
            .setStrokeStyle(2, 0xfde68a)
            .setInteractive({ useHandCursor: true });
        this.add.text(620, 514, '+ PATIENT WAVE', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        waveBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            for (let k = 0; k < 3; k++)
            {
                this.createPatient(40 - k * 34, 180 + k * 90, 'queue');
            }
            this.refreshView();
        });

        this.add.text(400, 574, 'Build Clinic rooms and hire Doctors to clear the patient queue faster and earn treatment fees', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.refreshView();
    }

    createPatient (x, y, state)
    {
        const sprite = this.add.sprite(x, y, 'dude', 4).setScale(0.95).setTint(0xf87171).setDepth(12);
        const badge = this.add.image(x, y - 27, 'firstaid').setDisplaySize(14, 14).setDepth(13);
        const p = { sprite, badge, state, room: null };
        this.patients.push(p);
        return p;
    }

    buildRoom (room)
    {
        if (room.built || this.cash < 80)
        {
            return;
        }
        this.cash -= 80;
        room.built = true;
        this.sparks.explode(14, room.x, room.y);
        this.refreshView();
    }

    hireDoctor (room)
    {
        if (!room.built || room.staffed || this.cash < 60)
        {
            return;
        }
        this.cash -= 60;
        room.staffed = true;
        this.sparks.explode(14, room.x + 50, room.y);
        this.refreshView();
    }

    refreshView ()
    {
        const built = this.rooms.filter((r) => r.built).length;
        const staffed = this.rooms.filter((r) => r.staffed).length;
        const queued = this.patients.filter((p) => p.state === 'queue').length;

        this.hudText.setText(`CASH: $${this.cash}    |    CURED: ${this.cured}    |    CLINICS: ${built}/3    |    DOCTORS: ${staffed}/3    |    QUEUE: ${queued}`);

        this.rooms.forEach((r) =>
        {
            r.cross.setVisible(r.built);
            r.doctor.setVisible(r.staffed);
            r.barBg.setVisible(r.staffed);
            r.barFill.setVisible(r.staffed);

            if (r.staffed)
            {
                r.bg.setFillStyle(0x0c4a6e, 0.92).setStrokeStyle(2.5, 0x38bdf8);
                r.title.setColor('#7dd3fc');
                r.note.setText('');
            }
            else if (r.built)
            {
                r.bg.setFillStyle(0x3b2f1e, 0.9).setStrokeStyle(2, 0xf59e0b);
                r.title.setColor('#fde68a');
                r.note.setX(422).setText('NEEDS DOCTOR ($60)').setColor('#fbbf24');
            }
            else
            {
                r.bg.setFillStyle(0x1e293b, 0.55).setStrokeStyle(2, 0x475569);
                r.title.setColor('#64748b');
                r.note.setX(400).setText('+ BUILD CLINIC ($80)').setColor('#94a3b8');
            }
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Steady stream of incoming sick customers
        this.spawnTimer += delta;
        const queued = this.patients.filter((p) => p.state === 'queue');
        if (this.spawnTimer >= 1900 && queued.length < 7)
        {
            this.spawnTimer = 0;
            this.createPatient(24, 170 + Phaser.Math.Between(0, 240), 'queue');
            this.refreshView();
        }

        //  Assign queued patients to any open staffed clinic
        for (const room of this.rooms)
        {
            if (room.staffed && !room.patient)
            {
                const next = this.patients.find((p) => p.state === 'queue');
                if (next)
                {
                    next.state = 'entering';
                    next.room = room;
                    room.patient = next;
                    room.progress = 0;
                    this.refreshView();
                }
            }

            if (room.patient && room.patient.state === 'treating')
            {
                room.progress += dt * 0.55;
                room.barFill.width = Math.min(1, room.progress) * 176;

                if (room.progress >= 1)
                {
                    const p = room.patient;
                    p.state = 'leaving';
                    p.room = null;
                    p.sprite.setTint(0x4ade80);
                    p.badge.setTexture('match3', 'Match3_Icon_32').setDisplaySize(20, 20);
                    room.patient = null;
                    room.barFill.width = 0;

                    this.cash += 30;
                    this.cured++;
                    this.sparks.explode(14, room.x, room.y);

                    const pop = this.add.text(room.x, room.y - 24, '+$30 CURED!', {
                        font: 'bold 14px Arial',
                        fill: '#4ade80',
                        stroke: '#000000',
                        strokeThickness: 3
                    }).setOrigin(0.5).setDepth(35);
                    this.tweens.add({ targets: pop, y: pop.y - 30, alpha: 0, duration: 750, onComplete: () => pop.destroy() });
                    this.refreshView();
                }
            }
        }

        //  Move patients along queue -> clinic -> cured exit
        let qSlot = 0;
        for (let i = this.patients.length - 1; i >= 0; i--)
        {
            const p = this.patients[i];
            if (p.state === 'queue')
            {
                const tx = 246 - (qSlot % 3) * 52;
                const ty = 190 + Math.floor(qSlot / 3) * 98 + (qSlot % 3) * 26;
                qSlot++;
                const dx = tx - p.sprite.x;
                const lerp = Math.min(1, dt * 4);
                p.sprite.x = Phaser.Math.Linear(p.sprite.x, tx, lerp);
                p.sprite.y = Phaser.Math.Linear(p.sprite.y, ty, lerp);
                if (dx < -4)
                {
                    p.sprite.anims.play('dude-left', true);
                }
                else if (dx > 4)
                {
                    p.sprite.anims.play('dude-right', true);
                }
                else
                {
                    p.sprite.anims.play('dude-turn', true);
                }
            }
            else if (p.state === 'entering')
            {
                const tx = p.room.x - 18;
                const ty = p.room.y + 7;
                const dx = tx - p.sprite.x;
                const lerp = Math.min(1, dt * 6);
                p.sprite.x = Phaser.Math.Linear(p.sprite.x, tx, lerp);
                p.sprite.y = Phaser.Math.Linear(p.sprite.y, ty, lerp);
                if (Phaser.Math.Distance.Between(p.sprite.x, p.sprite.y, tx, ty) < 8)
                {
                    p.state = 'treating';
                    p.sprite.anims.play('dude-turn', true);
                }
                else if (dx < -2)
                {
                    p.sprite.anims.play('dude-left', true);
                }
                else if (dx > 2)
                {
                    p.sprite.anims.play('dude-right', true);
                }
                else
                {
                    p.sprite.anims.play('dude-turn', true);
                }
            }
            else if (p.state === 'treating')
            {
                p.sprite.anims.play('dude-turn', true);
            }
            else if (p.state === 'leaving')
            {
                p.sprite.x += 125 * dt;
                p.sprite.anims.play('dude-right', true);
                if (p.sprite.x > 820)
                {
                    p.sprite.destroy();
                    p.badge.destroy();
                    this.patients.splice(i, 1);
                    continue;
                }
            }

            p.badge.setPosition(p.sprite.x, p.sprite.y - 27);
        }

        //  Auto-demo expands staffing & facilities as cash accumulates
        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer >= 2600)
            {
                this.demoTimer = 0;
                const unstaffed = this.rooms.find((r) => r.built && !r.staffed);
                const unbuilt = this.rooms.find((r) => !r.built);
                if (unstaffed && this.cash >= 60)
                {
                    this.hireDoctor(unstaffed);
                }
                else if (unbuilt && this.cash >= 80)
                {
                    this.buildRoom(unbuilt);
                }
            }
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
