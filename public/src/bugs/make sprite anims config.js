//  An anims object in the config of this.make.sprite now keeps the values of its animation, and passes on every
//  PlayAnimationConfig key it has. As before, it is only loaded unless it has play: true or a delayedPlay. The first
//  and fourth mummies should stand still, as they are only loaded. The second and third should walk, forever, the
//  third twice as fast, and the last should start walking, forever, after a second. Before the fix, repeat,
//  repeatDelay, delay and yoyo were set to 0 and false, so the second, third and last walked once and stopped, and
//  the frameRate of the third was ignored. The checks are made after 1.5 seconds.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('mummy', 'assets/sprites/metalslug_mummy37x45.png', { frameWidth: 37, frameHeight: 45, endFrame: 17 });
    }

    create ()
    {
        const walk = this.anims.create({
            key: 'walk',
            frames: this.anims.generateFrameNumbers('mummy'),
            frameRate: 12,
            repeat: -1,
            repeatDelay: 200
        });

        const make = (x, anims) => this.make.sprite({ x, y: 420, key: 'mummy', scale: 3, anims });

        const keyOnly = make(100, { key: 'walk' });
        const withPlay = make(250, { key: 'walk', play: true });
        const withRate = make(400, { key: 'walk', play: true, frameRate: 24 });
        const instance = make(550, walk);
        const delayed = make(700, { key: 'walk', delayedPlay: 1000 });

        const labels = [ '{ key }', '{ key, play }', '{ play, frameRate }', 'Animation', '{ delayedPlay }' ];

        labels.forEach((label, i) =>
        {
            this.add.text(100 + i * 150, 500, label, { fontFamily: 'Courier', fontSize: '13px' }).setOrigin(0.5, 0);
        });

        //  playAfterDelay sets the animation playing at once, but it only starts once the delay has passed
        const startedAtFirst = delayed.anims.hasStarted;

        this.time.delayedCall(1500, () =>
        {
            const checks = [
                { label: `{ key: 'walk' } is only loaded (isPlaying ${keyOnly.anims.isPlaying}, repeat ${keyOnly.anims.repeat})`, pass: !keyOnly.anims.isPlaying && keyOnly.anims.currentAnim === walk && keyOnly.anims.repeat === -1 },
                { label: `play: true keeps repeat -1 and repeatDelay 200 (got ${withPlay.anims.repeat}, ${withPlay.anims.repeatDelay})`, pass: withPlay.anims.isPlaying && withPlay.anims.repeat === -1 && withPlay.anims.repeatDelay === 200 },
                { label: `frameRate: 24 is used (got ${withRate.anims.frameRate})`, pass: withRate.anims.isPlaying && withRate.anims.frameRate === 24 },
                { label: `an Animation instance is only loaded (isPlaying ${instance.anims.isPlaying})`, pass: !instance.anims.isPlaying && instance.anims.currentAnim === walk },
                { label: `delayedPlay: 1000 waits, then plays forever (started ${startedAtFirst}, then ${delayed.anims.hasStarted}, repeat ${delayed.anims.repeat})`, pass: !startedAtFirst && delayed.anims.hasStarted && delayed.anims.isPlaying && delayed.anims.repeat === -1 }
            ];

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '14px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
