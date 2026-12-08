#version 300 es
precision mediump float;

// Input
in vec3 model_position;
in vec3 model_normal;
in vec2 model_uv;

// Uniforms
// material
uniform vec3 mat_color;
uniform vec3 mat_specular;
uniform float mat_shininess;
uniform sampler2D mat_texture;
// camera
uniform vec3 camera_position;
// lights
uniform vec3 ambient; // Ia
uniform int num_lights;
uniform vec3 light_positions[8];
uniform vec3 light_colors[8]; // Ip

// Output
out vec4 FragColor;

void main() {
    vec3 N = normalize(model_normal);
    vec3 V = normalize(camera_position - model_position);
    vec3 model_color = mat_color * texture(mat_texture, model_uv).rgb;
    vec3 diffuse_illum = vec3(0.0);
    vec3 specular_illum = vec3(0.0);
    vec3 ambient_illum;
    vec3 diffuse;
    vec3 specular;
    for (int i = 0; i < num_lights && i < 8; i++){
        vec3 L = normalize(light_positions[i] - model_position);
        float diffuse_factor = max(dot(N, L), 0.0);
        diffuse_illum += light_colors[i] * diffuse_factor;

        if (diffuse_factor > 0.0){
            vec3 R = reflect(-L, N);
            float specular_factor = pow(max(dot(R, V), 0.0), mat_shininess);
            specular_illum += light_colors[i] * specular_factor;
        }
        
        ambient_illum = ambient * model_color;
        diffuse = diffuse_illum * model_color;
        specular = specular_illum * mat_specular;
    }

    // Color
    FragColor = vec4(ambient_illum + diffuse + specular, 1.0);
}