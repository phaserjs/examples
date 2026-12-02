class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('day', 'assets/skies/sky4.png');
        this.load.image('night', 'assets/skies/space2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Split Day / Night Background for Two Different Timezones
        this.add.image(400, 300, 'day').setCrop(0, 0, 400, 600);
        this.add.image(400, 300, 'night').setCrop(400, 0, 400, 600);
        this.add.rectangle(200, 300, 400, 600, 0x0f172a, 0.24);
        this.add.rectangle(600, 300, 400, 600, 0x090d1a, 0.28);

        //  Sun glow (Day side) & Crescent Moon (Night side)
        this.add.circle(46, 136, 20, 0xfde047, 0.94);
        this.add.circle(46, 136, 34, 0xfde047, 0.24);
        this.add.circle(754, 136, 18, 0xe2e8f0, 0.94);
        this.add.circle(761, 131, 15, 0x0f172a, 1);

        //  Center Timezone Divider & Turn Server Mailbox
        this.add.rectangle(400, 300, 4, 600, 0x94a3b8, 0.65);
        this.add.rectangle(400, 126, 174, 42, 0x0f172a, 0.95).setStrokeStyle(2, 0x38bdf8);
        this.serverTxt = this.add.text(400, 126, 'TURN #4 IN TRANSIT', { font: 'bold 12px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        //  Title
        this.add.text(400, 24, 'Asynchronous Play', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left (YOU — Daytime) & Right (FRIEND — Nighttime) Headers
        this.add.rectangle(172, 82, 236, 56, 0x0f172a, 0.88).setStrokeStyle(2, 0xfbbf24);
        this.youClock = this.add.text(172, 70, 'YOU   •   ☀ 09:15 AM', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.youStatus = this.add.text(172, 93, 'ONLINE — PLAY YOUR TURN', { font: 'bold 11px Arial', fill: '#4ade80' }).setOrigin(0.5);

        this.add.rectangle(628, 82, 236, 56, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.friendClock = this.add.text(628, 70, 'FRIEND   •   ☾ 02:40 AM', { font: 'bold 14px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.friendStatus = this.add.text(628, 93, 'OFFLINE — RECEIVES LATER', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        //  Player Avatars
        this.add.image(172, 470, 'monsters', 'hero-warrior').setScale(0.56);
        this.add.image(628, 470, 'monsters', 'hero-mage').setScale(0.56).setFlipX(true);

        //  Mirrored 3x3 Boards (Left = Your View, Right = Friend's Delayed View)
        this.board = [ 'X', '', '', '', 'O', '', '', '', 'X' ];
        this.turnNumber = 4;
        this.inFlight = false;
        this.autoDemo = true;
        this.demoTimer = 0;

        this.leftCells = this.buildBoard(172, 286, true);
        this.rightCells = this.buildBoard(628, 286, false);
        this.renderBoards();

        //  Arcing Async Move Packet
        this.packet = this.add.container(400, 210).setDepth(20);
        const pBg = this.add.rectangle(0, 0, 108, 44, 0xfbbf24, 0.98).setStrokeStyle(2, 0xffffff);
        const pTxt = this.add.text(0, 0, '✉ MOVE #4', { font: 'bold 14px Arial', fill: '#0f172a' }).setOrigin(0.5);
        this.packet.add([ pBg, pTxt ]);
        this.packet.bg = pBg;
        this.packet.lbl = pTxt;
        this.packet.setVisible(false);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 40, max: 130 },
            lifespan: 360,
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Launch initial async move packet immediately so it soars over the Day/Night split
        this.playYourMove(2);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Open Cell on YOUR Board (Left) to Send an Async Move Across Timezones', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    buildBoard (cx, cy, interactive)
    {
        this.add.rectangle(cx, cy, 224, 224, 0x0b1120, 0.92).setStrokeStyle(2, interactive ? 0xfbbf24 : 0x38bdf8);
        const cells = [];
        for (let i = 0; i < 9; i++)
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = cx - 68 + col * 68;
            const y = cy - 68 + row * 68;
            const rect = this.add.rectangle(x, y, 58, 58, 0x1e293b).setStrokeStyle(2, 0x475569);
            const mark = this.add.text(x, y, '', { font: 'bold 28px Arial', fill: '#ffffff' }).setOrigin(0.5);
            if (interactive)
            {
                rect.setInteractive({ useHandCursor: true });
                rect.on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.playYourMove(i);
                });
            }
            cells.push({ rect, mark, x, y });
        }
        return cells;
    }

    renderBoards ()
    {
        for (let i = 0; i < 9; i++)
        {
            const v = this.board[i];
            const col = v === 'X' ? '#fde047' : '#38bdf8';
            this.leftCells[i].mark.setText(v).setColor(col);
            this.rightCells[i].mark.setText(v).setColor(col);
        }
    }

    playYourMove (idx)
    {
        if (this.inFlight || this.board[idx] !== '')
        {
            return;
        }
        this.inFlight = true;
        this.board[idx] = 'X';
        this.leftCells[idx].mark.setText('X').setColor('#fde047');
        this.sparks.explode(10, this.leftCells[idx].x, this.leftCells[idx].y);

        this.youStatus.setText('MOVE SENT — LOGGED OFF').setColor('#94a3b8');
        this.serverTxt.setText(`✉ TURN #${this.turnNumber} SENT (+5h)`);
        this.sendPacket(172, 628, 0xfbbf24, `✉ MOVE #${this.turnNumber}`, () =>
        {
            //  Hours later, Friend wakes up, receives your move, and replies!
            this.rightCells[idx].mark.setText('X').setColor('#fde047');
            this.friendClock.setText('FRIEND   •   ☀ 14:02 PM');
            this.friendStatus.setText('ONLINE — PLAYS REPLY!').setColor('#4ade80');
            this.youClock.setText('YOU   •   ☾ 21:02 PM');

            this.time.delayedCall(650, () => this.friendReply());
        });
    }

    friendReply ()
    {
        const open = this.board.map((v, i) => (v === '' ? i : -1)).filter((i) => i !== -1);
        if (open.length === 0)
        {
            this.board = [ 'X', '', '', '', 'O', '', '', '', '' ];
            this.renderBoards();
            this.inFlight = false;
            return;
        }
        const pick = Phaser.Utils.Array.GetRandom(open);
        this.board[pick] = 'O';
        this.rightCells[pick].mark.setText('O').setColor('#38bdf8');
        this.sparks.explode(10, this.rightCells[pick].x, this.rightCells[pick].y);

        this.turnNumber++;
        this.serverTxt.setText(`✉ TURN #${this.turnNumber} REPLY (+7h)`);
        this.sendPacket(628, 172, 0x38bdf8, `✉ MOVE #${this.turnNumber}`, () =>
        {
            this.leftCells[pick].mark.setText('O').setColor('#38bdf8');
            this.youClock.setText('YOU   •   ☀ 09:15 AM');
            this.youStatus.setText('YOUR TURN — CLICK A CELL!').setColor('#4ade80');
            this.friendClock.setText('FRIEND   •   ☾ 02:40 AM');
            this.friendStatus.setText('OFFLINE — WAITING').setColor('#94a3b8');
            this.inFlight = false;

            //  Reset cleanly if board fills up
            if (this.board.every((v) => v !== ''))
            {
                this.time.delayedCall(700, () =>
                {
                    this.board = [ '', '', '', '', '', '', '', '', '' ];
                    this.renderBoards();
                });
            }
        });
    }

    sendPacket (fromX, toX, color, label, onArrive)
    {
        this.packet.bg.setFillStyle(color, 0.96);
        this.packet.lbl.setText(label);
        this.packet.setPosition(fromX, 240).setVisible(true);

        const state = { p: 0 };
        this.tweens.add({
            targets: state,
            p: 1,
            duration: 1450,
            ease: 'Sine.easeInOut',
            onUpdate: () =>
            {
                const x = Phaser.Math.Linear(fromX, toX, state.p);
                const y = 240 - Math.sin(state.p * Math.PI) * 90;
                this.packet.setPosition(x, y);
            },
            onComplete: () =>
            {
                this.packet.setVisible(false);
                this.sparks.explode(12, toX, 240);
                onArrive();
            }
        });
    }

    update (time, delta)
    {
        if (this.autoDemo && !this.inFlight)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 1500)
            {
                this.demoTimer = 0;
                const open = this.board.map((v, i) => (v === '' ? i : -1)).filter((i) => i !== -1);
                if (open.length > 0) this.playYourMove(open[0]);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
