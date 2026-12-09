//  group.playAnimation(key, startFrame) and rope.play(key, ignoreIfPlaying, startFrame) now start the animation
//  on the given frame index. Before the fix, both started on the first frame. group.playAnimation passed startFrame
//  on as ignoreIfPlaying, so a second call left the members already playing the animation where they were.
//  The animations are paused, so the members and the Rope stay on the frames they started on.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('mummy', 'assets/animations/mummy37x45.png', { frameWidth: 37, frameHeight: 45 });
    }

    create ()
    {
        //  18 frames, so frame index 5 is the 6th frame
        this.anims.create({
            key: 'walk',
            frames: this.anims.generateFrameNumbers('mummy'),
            frameRate: 10,
            repeat: -1
        });

        const group = this.add.group();

        for (let i = 0; i < 4; i++)
        {
            group.create(130 + i * 120, 330, 'mummy').setScale(2);
        }

        const members = group.getChildren();

        group.playAnimation('walk', 5);

        const startedAt5 = members.every(member => member.anims.isPlaying && member.anims.currentFrame.index === 6);

        //  Again, now that they are playing it
        group.playAnimation('walk', 9);

        const startedAt9 = members.every(member => member.anims.currentFrame.index === 10);

        const rope = this.add.rope(620, 480, 'mummy', 0, 12).setScale(2);

        rope.play('walk', false, 12);

        const ropeStartedAt12 = rope.anims.isPlaying && rope.anims.currentFrame.index === 13;

        this.anims.pauseAll();

        this.add.text(130, 390, 'group.playAnimation(\'walk\', 9)', { fontFamily: 'Courier', fontSize: '14px' });
        this.add.text(320, 540, 'rope.play(\'walk\', false, 12)', { fontFamily: 'Courier', fontSize: '14px' });

        const checks = [
            { label: 'group.playAnimation(\'walk\', 5) starts each member on frame 6', pass: startedAt5 },
            { label: 'group.playAnimation(\'walk\', 9) moves them all to frame 10', pass: startedAt9 },
            { label: 'rope.play(\'walk\', false, 12) starts the Rope on frame 13', pass: ropeStartedAt12 }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
