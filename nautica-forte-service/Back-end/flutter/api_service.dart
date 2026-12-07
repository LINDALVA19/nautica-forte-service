// Exemplo de integração do app Flutter com a API.
// 1) pubspec.yaml -> dependencies: http: ^1.2.0
// 2) Emulador Android: 10.0.2.2 | Simulador iOS: localhost | Celular físico: IP da sua máquina (ex.: 192.168.0.10)
// 3) Android em DEV com http (sem TLS): android/app/src/main/AndroidManifest.xml -> <application android:usesCleartextTraffic="true" ...>
//    (remova isso em produção e use HTTPS)
import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiService {
  static const String baseUrl = 'http://10.0.2.2:3000/api';
  static String? _token;
  static Map<String, dynamic>? usuario;

  static Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_token != null) 'Authorization': 'Bearer $_token',
      };

  static dynamic _tratar(http.Response r) {
    final body = r.body.isEmpty ? null : jsonDecode(r.body);
    if (r.statusCode >= 200 && r.statusCode < 300) return body;
    throw Exception(body is Map ? (body['erro'] ?? 'Erro ${r.statusCode}') : 'Erro ${r.statusCode}');
  }

  static Future<void> login(String email, String senha) async {
    final r = await http.post(Uri.parse('$baseUrl/auth/login'),
        headers: _headers, body: jsonEncode({'email': email, 'senha': senha}));
    final body = _tratar(r);
    _token = body['token'];
    usuario = body['usuario'];
  }

  static Future<List<dynamic>> listarChamados() async =>
      _tratar(await http.get(Uri.parse('$baseUrl/chamados'), headers: _headers));

  static Future<Map<String, dynamic>> criarChamado(Map<String, dynamic> dados) async =>
      _tratar(await http.post(Uri.parse('$baseUrl/chamados'), headers: _headers, body: jsonEncode(dados)));

  /// caminhos: lista de caminhos locais de fotos/vídeos (ex.: vindos do image_picker)
  static Future<void> enviarMidias(int chamadoId, List<String> caminhos) async {
    final req = http.MultipartRequest('POST', Uri.parse('$baseUrl/chamados/$chamadoId/midias'));
    if (_token != null) req.headers['Authorization'] = 'Bearer $_token';
    for (final c in caminhos) {
      req.files.add(await http.MultipartFile.fromPath('arquivos', c));
    }
    _tratar(await http.Response.fromStream(await req.send()));
  }

  static Future<Map<String, dynamic>> atualizarStatus(int chamadoId, String status) async =>
      _tratar(await http.patch(Uri.parse('$baseUrl/chamados/$chamadoId/status'),
          headers: _headers, body: jsonEncode({'status': status})));

  static Future<List<dynamic>> notificacoes() async =>
      _tratar(await http.get(Uri.parse('$baseUrl/notificacoes'), headers: _headers));
}

// Corpo esperado em criarChamado:
// {
//   "embarcacao":  {"nome":"Christine","tipo":"Lancha","modelo":"Fibrafort 27","ano":2026,"motorizacao":"2x Mercury 200"},
//   "localizacao": {"marina":"Marina Example","vaga":"Píer B-12","cidade":"Olinda","estado":"PE"},
//   "servico":     {"tipo":"corretiva","descricao":"Motor falhando em baixa rotação","dataPreferida":"2026-12-10","periodoPreferido":"manha"}
// }
// Para mostrar imagem protegida: Image.network('$baseUrl/..${midia.url}', headers: {'Authorization': 'Bearer ...'})
