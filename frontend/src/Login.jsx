import { useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'

function Login({ setToken }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mensagem, setMensagem] = useState('')
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    try {
      const response = await axios.post('http://127.0.0.1:5000/login', { username, password })
      
      // 1. Salva o token no estado do App (para navegação)
      setToken(response.data.access_token)
      
      // 2. Salva o token no navegador (para o Dashboard usar na requisição)
      localStorage.setItem('token_fii', response.data.access_token)
      
      navigate('/dashboard')
    } catch (error) {
      setMensagem('Erro: ' + (error.response?.data?.msg || 'Falha ao conectar'))
    }
  }

  return (
    <div style={{ padding: '50px', textAlign: 'center', fontFamily: 'Arial' }}>
      <h1>Acesso ao Investidor 🔒</h1>
      <div style={{ margin: '0 auto', maxWidth: '300px', border: '1px solid #ccc', padding: '20px', borderRadius: '10px' }}>
        <input type="text" placeholder="Usuário" value={username} onChange={e => setUsername(e.target.value)} style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }} />
        <input type="password" placeholder="Senha" value={password} onChange={e => setPassword(e.target.value)} style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }} />
        
        <button onClick={handleLogin} style={{ width: '100%', padding: '10px', backgroundColor: '#007bff', color: 'white', border: 'none', cursor: 'pointer' }}>Entrar</button>
        
        <p style={{ marginTop: '15px' }}>
          Não tem conta? <Link to="/register">Cadastre-se aqui</Link>
        </p>
        
        {mensagem && <p style={{ color: 'red' }}>{mensagem}</p>}
      </div>
    </div>
  )
}
export default Login