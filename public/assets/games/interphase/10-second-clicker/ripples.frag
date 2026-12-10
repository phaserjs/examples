//  Based on an original effect by joltz0r and Altered

#pragma phaserTemplate(shaderName)

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform vec3 uColor;

varying vec2 outTexCoord;

void main ()
{
    vec2 p = outTexCoord * 10.0 - vec2(19.0);
    vec2 i = p;
    float c = 1.0;
    float inten = 0.05;

    for (int n = 0; n < 8; n++)
    {
        float t = uTime * (0.7 - (0.2 / float(n + 1)));
        i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
        c += 1.0 / length(vec2(p.x / (2.0 * sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
    }

    c /= float(8);
    c = 1.5 - sqrt(pow(c, 2.0));

    gl_FragColor = vec4(uColor * c * c * c * c, 1.0);
}
