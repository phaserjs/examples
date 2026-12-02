class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spooky.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Sprite Animation Events & Chained Actions', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Define animations from the knight atlas
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: 1
        });

        this.anims.create({
            key: 'attack',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 16,
            repeat: 0
        });

        this.anims.create({
            key: 'guard',
            frames: this.anims.generateFrameNames('knight', { prefix: 'guard/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 10,
            repeat: 0
        });

        this.knight = this.add.sprite(280, 350, 'knight')
            .setScale(3.5)
            .setOrigin(0.5, 1);

        //  Event log panel on the right
        this.add.rectangle(600, 300, 320, 320, 0x0d1520, 0.78).setStrokeStyle(2, 0x66aaff);
        this.logLines = [];
        this.logText = this.add.text(458, 158, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#cceeff',
            lineSpacing: 6
        });

        //  Listen to Sprite animation lifecycle events
        this.knight.on('animationstart', (anim) =>
        {
            this.pushLog(`START:    ${anim.key}`);
        });

        this.knight.on('animationupdate', (anim, frame) =>
        {
            //  Trigger a flash right on the strike frame of the attack animation
            if (anim.key === 'attack' && frame.index === 6)
            {
                this.pushLog('UPDATE:   attack hit frame 6!');
                this.cameras.main.shake(100, 0.005);
            }
        });

        this.knight.on('animationcomplete', (anim) =>
        {
            this.pushLog(`COMPLETE: ${anim.key} -> idle`);
            this.knight.play('idle');
        });

        //  Action buttons along the bottom
        const actions = [ 'attack', 'run', 'guard', 'idle' ];
        actions.forEach((key, i) =>
        {
            const btn = this.add.text(140 + i * 170, 520, `Play "${key}"`, {
                fontFamily: 'Arial',
                fontSize: '18px',
                color: '#ffffff',
                backgroundColor: '#254264',
                padding: { x: 16, y: 8 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#3b6aa0'));
            btn.on('pointerout', () => btn.setBackgroundColor('#254264'));
            btn.on('pointerdown', () => this.knight.play(key));
        });

        //  Play attack immediately so events populate right away
        this.knight.play('attack');
    }

    pushLog (entry)
    {
        this.logLines.push(entry);
        if (this.logLines.length > 13)
        {
            this.logLines.shift();
        }
        this.logText.setText(this.logLines.join('\n'));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a2430',
    pixelArt: true,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
