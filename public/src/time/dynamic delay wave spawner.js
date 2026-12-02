class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('baddie', 'assets/sprites/space-baddie.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Dynamic Delay Wave Spawner (TimerEvent.reset)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.enemies = [];
        this.spawnDelay = 900;
        this.spawned = 0;

        this.hud = this.add.text(400, 560, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ffcc'
        }).setOrigin(0.5);

        //  Create a repeating timer event whose delay speeds up dynamically over time
        this.spawner = this.time.addEvent({
            delay: this.spawnDelay,
            loop: true,
            callback: this.spawnEnemy,
            callbackScope: this
        });

        //  Seed 3 enemies immediately so the wave is already underway
        this.spawnEnemy();
        this.spawnEnemy();
        this.spawnEnemy();

        this.input.on('pointerdown', () =>
        {
            this.spawnDelay = 900;
            this.spawner.reset({
                delay: this.spawnDelay,
                loop: true,
                callback: this.spawnEnemy,
                callbackScope: this
            });
        });
    }

    spawnEnemy ()
    {
        this.spawned++;
        const x = Phaser.Math.Between(70, 730);
        const enemy = this.add.sprite(x, 75, 'baddie')
            .setScale(2.4)
            .setTint(Phaser.Display.Color.HSVToRGB((this.spawned * 0.07) % 1, 0.7, 1).color);

        this.enemies.push({ sprite: enemy, speed: Phaser.Math.Between(90, 175) });

        //  Every 3 spawns, accelerate the spawn rate down to a floor of 160ms
        if (this.spawned % 3 === 0 && this.spawnDelay > 160)
        {
            this.spawnDelay = Math.max(160, Math.round(this.spawnDelay * 0.85));
            this.spawner.reset({
                delay: this.spawnDelay,
                loop: true,
                callback: this.spawnEnemy,
                callbackScope: this
            });
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        for (let i = this.enemies.length - 1; i >= 0; i--)
        {
            const e = this.enemies[i];
            e.sprite.y += e.speed * dt;
            if (e.sprite.y > 540)
            {
                e.sprite.destroy();
                this.enemies.splice(i, 1);
            }
        }

        this.hud.setText(
            `Spawned: ${this.spawned}  |  Current Delay: ${this.spawnDelay}ms  |  Click anywhere to reset speed`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
