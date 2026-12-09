//  An anims object in the config of this.make.sprite is now played as the PlayAnimationConfig its type says it
//  is. The first four mummies should walk, forever, the third twice as fast, and the last should stand still,
//  as its config has play: false. Before the fix, an object with no play: true, or an Animation instance, was
//  only loaded, so the first and fourth stood still. One with play: true had its repeat, repeatDelay, delay and
//  yoyo set to 0 and false, so the second walked once and stopped, and the frameRate of the third was ignored.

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
        const withRate = make(400, { key: 'walk', frameRate: 24 });
        const instance = make(550, walk);
        const loadOnly = make(700, { key: 'walk', play: false });

        const labels = [ '{ key }', '{ key, play }', '{ key, frameRate }', 'Animation', '{ play: false }' ];

        labels.forEach((label, i) =>
        {
            this.add.text(100 + i * 150, 500, label, { fontFamily: 'Courier', fontSize: '13px' }).setOrigin(0.5, 0);
        });

        const checks = [
            { label: `{ key: 'walk' } plays (isPlaying ${keyOnly.anims.isPlaying})`, pass: keyOnly.anims.isPlaying },
            { label: `play: true keeps repeat -1 and repeatDelay 200 (got ${withPlay.anims.repeat}, ${withPlay.anims.repeatDelay})`, pass: withPlay.anims.isPlaying && withPlay.anims.repeat === -1 && withPlay.anims.repeatDelay === 200 },
            { label: `frameRate: 24 is used (got ${withRate.anims.frameRate})`, pass: withRate.anims.isPlaying && withRate.anims.frameRate === 24 },
            { label: `an Animation instance plays (isPlaying ${instance.anims.isPlaying})`, pass: instance.anims.isPlaying && instance.anims.repeat === -1 },
            { label: `play: false only loads (isPlaying ${loadOnly.anims.isPlaying}, anim ${loadOnly.anims.currentAnim && loadOnly.anims.currentAnim.key})`, pass: !loadOnly.anims.isPlaying && loadOnly.anims.currentAnim === walk }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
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
