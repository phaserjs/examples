class Example extends Phaser.Scene
{
    layers = [];
    focusIndex = 1;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        //  Far background layer.
        const bgLayer = this.add.layer();
        const bg = this.add.image(400, 300, 'bg');
        bgLayer.add(bg);
        bgLayer.enableFilters();
        const bgBlur = bgLayer.filters.internal.addBlur(1, 2, 2, 2);

        //  Midground hero layer.
        const midLayer = this.add.layer();
        const hero = this.add.image(400, 315, 'contra').setScale(1.2);
        midLayer.add(hero);
        midLayer.enableFilters();
        const midBlur = midLayer.filters.internal.addBlur(1, 2, 2, 0);

        //  Foreground sprites layer.
        const fgLayer = this.add.layer();
        const fgSprites = [];
        const positions = [ [ 145, 220 ], [ 660, 210 ], [ 160, 430 ], [ 645, 425 ] ];
        for (let i = 0; i < positions.length; i++)
        {
            const s = this.add.sprite(positions[i][0], positions[i][1], 'jellies', `NoShadow/Jelly${i + 1}`).setScale(0.5);
            fgLayer.add(s);
            fgSprites.push({ sprite: s, baseY: positions[i][1], phase: i * 1.3 });
        }
        fgLayer.enableFilters();
        const fgBlur = fgLayer.filters.internal.addBlur(1, 2, 2, 2);

        this.layers = [
            { name: 'BACKGROUND (FAR)', blur: bgBlur },
            { name: 'HERO (MIDGROUND)', blur: midBlur },
            { name: 'JELLIES (FOREGROUND)', blur: fgBlur }
        ];
        this.fgSprites = fgSprites;
        this.hero = hero;

        this.add.text(400, 18, 'Blur Filter: 3-Layer Depth-of-Field Rack Focus', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 562, '', {
            fontFamily: 'monospace',
            fontSize: '12.5px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#000000aa',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.setFocus(1);

        const nextFocus = () =>
        {
            this.setFocus((this.focusIndex + 1) % 3);
        };

        this.input.on('pointerdown', nextFocus);
        this.input.keyboard.on('keydown-SPACE', nextFocus);
        this.input.keyboard.on('keydown-ONE', () => { this.setFocus(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.setFocus(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.setFocus(2); });
    }

    setFocus (index)
    {
        this.focusIndex = index;

        for (let i = 0; i < this.layers.length; i++)
        {
            const dist = Math.abs(i - index);
            const targetStrength = dist === 0 ? 0 : (dist === 1 ? 1.8 : 3.2);
            this.tweens.add({
                targets: this.layers[i].blur,
                strength: targetStrength,
                duration: 380,
                ease: 'Sine.easeInOut'
            });
        }

        this.statusText.setText(
            `Focused Layer: ${this.layers[index].name}  |  Click / SPACE / 1-3: rack focus`
        );
    }

    update (time)
    {
        const t = time * 0.002;
        this.hero.y = 315 + Math.sin(t) * 10;

        for (const item of this.fgSprites)
        {
            item.sprite.y = item.baseY + Math.sin(t * 1.4 + item.phase) * 14;
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1a1024',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
