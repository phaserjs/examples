class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('lamp', 'assets/sprites/skullcandle.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Cave viewport background & darkness shroud
        this.add.image(400, 175, 'bg').setDisplaySize(800, 350);
        this.add.rectangle(400, 290, 800, 620, 0x0b101b).setOrigin(0.5, 0);
        this.add.rectangle(400, 175, 740, 212).setStrokeStyle(2, 0x475569);

        //  Stone arch exit & cave floor
        this.add.rectangle(400, 260, 736, 40, 0x262020);
        this.add.rectangle(665, 198, 72, 92, 0x0f172a).setStrokeStyle(3, 0x64748b);
        this.add.text(665, 144, 'NORTH ARCH', { fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8' }).setOrigin(0.5);

        //  Cave interactive sprites
        this.hero = this.add.image(150, 224, 'monsters', 'hero-ranger').setScale(0.56);
        this.lamp = this.add.image(325, 226, 'lamp').setScale(0.68);
        this.lampGlow = this.add.image(325, 214, 'flares', 'yellow').setScale(0.8).setBlendMode('ADD').setAlpha(0.25);
        this.chest = this.add.image(490, 232, 'crate').setScale(0.86);
        this.ruby = this.add.image(490, 198, 'diamond').setScale(1.15).setVisible(false);

        this.darkVeil = this.add.rectangle(400, 175, 736, 208, 0x05070e, 0.72).setDepth(5);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ], lifespan: 420, speed: { min: 40, max: 120 },
            scale: { start: 0.35, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(8);

        this.add.text(400, 26, 'Text Parser', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5).setDepth(10);

        //  Retro parser terminal panel
        this.add.rectangle(400, 418, 740, 240, 0x0f172a, 0.96).setStrokeStyle(2, 0x38bdf8, 0.8);
        this.add.text(46, 308, 'ADVENTURE PARSER  —  TYPE A VERB + NOUN AND PRESS ENTER', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#38bdf8'
        });

        this.logText = this.add.text(48, 330, '', {
            fontFamily: 'monospace', fontSize: '14px', color: '#e2e8f0', lineSpacing: 6, wordWrap: { width: 700 }
        });

        this.add.rectangle(400, 464, 704, 34, 0x020617).setStrokeStyle(1.5, 0x4ade80, 0.8);
        this.inputText = this.add.text(60, 464, '> ', {
            fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0, 0.5);
        this.cursor = this.add.rectangle(86, 464, 10, 18, 0x4ade80).setOrigin(0, 0.5);
        this.tweens.add({ targets: this.cursor, alpha: 0, duration: 360, yoyo: true, repeat: -1 });

        //  Quick command chips for mouse interaction
        const chips = [ 'LOOK', 'TAKE LAMP', 'OPEN CHEST', 'TAKE RUBY', 'GO NORTH', 'RESET' ];
        chips.forEach((cmd, i) =>
        {
            const cx = 104 + i * 118;
            const btn = this.add.rectangle(cx, 512, 108, 28, 0x1e293b)
                .setStrokeStyle(1.5, 0x64748b).setInteractive({ useHandCursor: true });
            this.add.text(cx, 512, cmd, {
                fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#cbd5e1'
            }).setOrigin(0.5);

            btn.on('pointerover', () => btn.setStrokeStyle(2, 0xfde047));
            btn.on('pointerout', () => btn.setStrokeStyle(1.5, 0x64748b));
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.typed = '';
                this.parseCommand(cmd);
            });
        });

        this.add.text(400, 568, 'Type commands like TAKE LAMP, OPEN CHEST, LOOK, or click a quick verb chip below', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        //  Keyboard parser input
        this.input.keyboard.on('keydown', (ev) =>
        {
            this.autoDemo = false;
            if (ev.key === 'Backspace')
            {
                this.typed = this.typed.slice(0, -1);
            }
            else if (ev.key === 'Enter' && this.typed.trim().length > 0)
            {
                const cmd = this.typed.trim();
                this.typed = '';
                this.parseCommand(cmd);
            }
            else if (ev.key.length === 1 && /^[a-zA-Z0-9 ]$/.test(ev.key) && this.typed.length < 28)
            {
                this.typed += ev.key.toUpperCase();
            }
            this.refreshInput();
        });

        this.autoDemo = true;
        this.demoStep = 1;
        this.demoCmds = [ 'TAKE LAMP', 'OPEN CHEST', 'TAKE RUBY', 'GO NORTH', 'RESET' ];
        this.resetRoom();

        //  Pre-seed TAKE LAMP immediately so thumbnail shows lit cave, parsed response & live typing prompt
        this.parseCommand('TAKE LAMP');
        this.typed = 'OPEN CHEST';
        this.refreshInput();

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.typeAndRun(this.demoCmds[this.demoStep]);
                this.demoStep = (this.demoStep + 1) % this.demoCmds.length;
            }
        });
    }

    resetRoom ()
    {
        this.state = { hasLamp: false, chestOpen: false, hasRuby: false, escaped: false };
        this.typed = '';
        this.lines = [ 'You are in a dark cave. A brass lamp glints on the floor.' ];
        this.hero.setPosition(150, 224);
        this.lamp.setPosition(325, 226).setVisible(true);
        this.lampGlow.setPosition(325, 214).setScale(0.8).setAlpha(0.25);
        this.chest.setTint(0xffffff).setScale(0.86);
        this.ruby.setVisible(false);
        this.darkVeil.setAlpha(0.72);
        this.refreshLog();
        this.refreshInput();
    }

    typeAndRun (cmd)
    {
        this.typed = '';
        let idx = 0;
        this.time.addEvent({
            delay: 75,
            repeat: cmd.length,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (idx < cmd.length)
                {
                    this.typed += cmd[idx++];
                    this.refreshInput();
                }
                else
                {
                    this.typed = '';
                    this.parseCommand(cmd);
                }
            }
        });
    }

    parseCommand (raw)
    {
        const clean = raw.trim().toUpperCase();
        const words = clean.split(/\s+/);
        const verb = words[0];
        const noun = words.slice(1).join(' ');
        this.pushLog(`> ${clean}`);

        if (verb === 'RESET' || verb === 'RESTART')
        {
            this.resetRoom();
            return;
        }
        if (verb === 'LOOK' || verb === 'EXAMINE')
        {
            const detail = this.state.hasLamp
                ? 'Warm lamplight reveals a wooden chest and the North Arch.'
                : 'Pitch black! Only a brass LAMP glints nearby.';
            this.pushLog(detail);
        }
        else if ((verb === 'TAKE' || verb === 'GET' || verb === 'GRAB') && noun.includes('LAMP'))
        {
            if (this.state.hasLamp)
            {
                this.pushLog('You are already carrying the glowing lamp.');
            }
            else
            {
                this.state.hasLamp = true;
                this.tweens.add({ targets: this.hero, x: 255, duration: 280, ease: 'Cubic.easeOut' });
                this.tweens.add({ targets: this.darkVeil, alpha: 0.08, duration: 360 });
                this.lamp.setPosition(288, 224);
                this.lampGlow.setPosition(288, 212).setScale(2.1).setAlpha(0.55);
                this.sparks.explode(14, 288, 214);
                this.pushLog('Taken. The cave glows! A wooden CHEST sits ahead.');
            }
        }
        else if ((verb === 'OPEN' || verb === 'UNLOCK') && noun.includes('CHEST'))
        {
            if (!this.state.hasLamp)
            {
                this.pushLog('It is too dark to find the latch. Try TAKE LAMP first.');
            }
            else if (this.state.chestOpen)
            {
                this.pushLog('The chest is already open.');
            }
            else
            {
                this.state.chestOpen = true;
                this.chest.setTint(0x94a3b8);
                this.ruby.setVisible(true);
                this.sparks.explode(14, 490, 200);
                this.pushLog('You pry open the chest! A gleaming RUBY rests inside.');
            }
        }
        else if ((verb === 'TAKE' || verb === 'GET') && (noun.includes('RUBY') || noun.includes('GEM')))
        {
            if (!this.state.chestOpen || this.state.hasRuby)
            {
                this.pushLog(this.state.hasRuby ? 'You already pocketed the ruby.' : 'You see no ruby here yet.');
            }
            else
            {
                this.state.hasRuby = true;
                this.ruby.setVisible(false);
                this.sparks.explode(16, 490, 198);
                this.pushLog('You take the ruby! The NORTH ARCH awaits.');
            }
        }
        else if (verb === 'GO' || verb === 'NORTH' || verb === 'EXIT')
        {
            if (!this.state.hasLamp)
            {
                this.pushLog('Too dark to navigate the exit safely!');
            }
            else
            {
                this.state.escaped = true;
                this.tweens.add({ targets: [ this.hero, this.lamp, this.lampGlow ], x: '+=340', duration: 480, ease: 'Cubic.easeInOut' });
                this.pushLog(this.state.hasRuby ? 'You exit the cavern victorious with the ruby!' : 'You step through the North Arch into daylight!');
            }
        }
        else
        {
            this.pushLog(`I don't understand "${clean}". Try LOOK, TAKE LAMP, OPEN CHEST, GO NORTH.`);
        }
        this.refreshInput();
    }

    pushLog (line)
    {
        this.lines.push(line);
        if (this.lines.length > 5)
        {
            this.lines.shift();
        }
        this.refreshLog();
    }

    refreshLog ()
    {
        this.logText.setText(this.lines.join('\n'));
    }

    refreshInput ()
    {
        this.inputText.setText(`> ${this.typed}`);
        this.cursor.x = this.inputText.x + this.inputText.width + 4;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101b',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
