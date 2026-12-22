self.addEventListener('message', evento => {
  if (evento.data === 'ydale:cache-por-cuenta') evento.ports[0]?.postMessage(true)
})
