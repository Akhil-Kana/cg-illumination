#version 300 es
precision highp float;

// Attributes
in vec3 position;
in vec2 uv;

// Uniforms
// projection 3D to 2D
uniform mat4 world;
uniform mat4 view;
uniform mat4 projection;
// height displacement
uniform vec2 ground_size;
uniform float height_scalar;
uniform sampler2D heightmap;
// material
uniform float mat_shininess;
uniform vec2 texture_scale;
// camera
uniform vec3 camera_position;
// lights
uniform int num_lights;
uniform vec3 light_positions[8];
uniform vec3 light_colors[8]; // Ip

// Output
out vec2 model_uv;
out vec3 diffuse_illum;
out vec3 specular_illum;

void main() {
    float height = texture(heightmap, uv).r * height_scalar;

    vec3 displaced_position = position;
    displaced_position.y += height;

    vec2 text = 1.0 / vec2(textureSize(heightmap, 0));

    float left_height = texture(heightmap, uv - vec2(text.x, 0.0)).r * height_scalar;
    float right_height = texture(heightmap, uv + vec2(text.x, 0.0)).r * height_scalar;
    float down_height = texture(heightmap, uv - vec2(0.0, text.y)).r * height_scalar;
    float up_height = texture(heightmap, uv + vec2(0.0, text.y)).r * height_scalar;

    float height_dx = (right_height - left_height) / (2.0 * text.x);
    float height_dz = (up_height - down_height) / (2.0 * text.y); 


    // Get initial position of vertex (prior to height displacement)
    vec3 local_normal = normalize(vec3(-height_dx, 1.0, -height_dz));
    vec4 world_pos = world * vec4(displaced_position, 1.0);
    vec3 N = normalize(transpose(inverse(mat3(world))) * local_normal);
    vec3 V = normalize(camera_position - world_pos.xyz);

    // Pass diffuse and specular illumination onto the fragment shader
    diffuse_illum = vec3(0.0, 0.0, 0.0);
    specular_illum = vec3(0.0, 0.0, 0.0);

    // Pass vertex texcoord onto the fragment shader
    for (int i = 0; i < num_lights && i < 8; i++){
        vec3 L = normalize(light_positions[i] - world_pos.xyz);
        
        float diffuse_factor = max(dot(N, L), 0.0);
        diffuse_illum += light_colors[i] * diffuse_factor;

        if (diffuse_factor > 0.0){
            vec3 R = reflect(-L, N);
            float specular_factor = pow(max(dot(R, V), 0.0), mat_shininess);
            specular_illum += light_colors[i] * specular_factor;
        }
    }
    model_uv = uv * texture_scale;

    // Transform and project vertex from 3D world-space to 2D screen-space
    gl_Position = projection * view * world_pos;
}
