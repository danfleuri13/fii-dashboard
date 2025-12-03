import { useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'

function Register() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('') // Novo estado para email
  const [password, setPassword] = useState('')
  const [mensagem, setMensagem] = useState('')
  const navigate = useNavigate()

  const handleRegister = async () => {
    try {
      // Enviando o email para o backend
      await axios.post('http://127.0.0.1:5000/register', { username, email, password })
      alert('Cadastro realizado! Faça login.')
      navigate('/') // Volta para a tela de login
    } catch (error) {
      setMensagem('Erro: ' + (error.response?.data?.msg || error.message))
    }
  }

  return (
    <div style={{ padding: '50px', textAlign: 'center', fontFamily: 'Arial' }}>
      <h1>Novo Cadastro 📝</h1>
      <div style={{ margin: '0 auto', maxWidth: '300px', border: '1px solid #ccc', padding: '20px', borderRadius: '10px' }}>
        
        <label style={{ display: 'block', textAlign: 'left' }}>Usuário:</label>
        <input type="text" value={username} onChange={e => setUsername(e.target.value)} style={{ width: '100%', marginBottom: '10px', padding: '8px' }} />
        
        <label style={{ display: 'block', textAlign: 'left' }}>Email:</label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', marginBottom: '10px', padding: '8px' }} />
        
        <label style={{ display: 'block', textAlign: 'left' }}>Senha:</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ width: '100%', marginBottom: '10px', padding: '8px' }} />
        
        <button onClick={handleRegister} style={{ width: '100%', padding: '10px', backgroundColor: '#28a745', color: 'white', border: 'none', cursor: 'pointer' }}>Criar Conta</button>
        
        <p style={{ marginTop: '15px' }}>
          <Link to="/">Voltar para Login</Link>
        </p>
        
        {mensagem && <p style={{ color: 'red' }}>{mensagem}</p>}
      </div>
    </div>
  )
}
export default Register