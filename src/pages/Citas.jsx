import { useEffect, useState } from 'react';
import axios from 'axios';
import { CalendarDays, Clock, Plus, Phone, MessageSquare, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Citas() {
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  // Formulario nueva cita
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [servicio, setServicio] = useState('');
  const [fechaHoraInicio, setFechaHoraInicio] = useState('');
  const [fechaHoraFin, setFechaHoraFin] = useState('');

  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  });

  const fetchCitas = async () => {
    try {
      const res = await axios.get('http://localhost:8080/api/v1/citas', getAuthHeaders());
      setCitas(res.data);
    } catch (err) {
      console.error('Error cargando citas', err);
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    fetchCitas();
  }, []);

  const handleAgendar = async (e) => {
    e.preventDefault();
    setError('');
    setExito('');
    setLoading(true);

    try {
      await axios.post(
          'http://localhost:8080/api/v1/citas',
          {
            clienteNombre,
            clienteTelefono,
            servicio,
            fechaHoraInicio,
            fechaHoraFin,
          },
          getAuthHeaders()
      );

      setClienteNombre('');
      setClienteTelefono('');
      setServicio('');
      setFechaHoraInicio('');
      setFechaHoraFin('');
      setExito('Cita agendada correctamente.');
      fetchCitas();
    } catch (err) {
      const msg =
          typeof err.response?.data === 'string'
              ? err.response.data
              : err.response?.data?.mensaje || 'Error al agendar cita';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const enviarRecordatorioWhatsApp = (cita) => {
    const telLimpio = (cita.clienteTelefono || '').replace(/\D/g, '');
    const fecha = new Date(cita.fechaHoraInicio).toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    const hora = new Date(cita.fechaHoraInicio).toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const mensaje = `Hola ${cita.clienteNombre}, te recordamos tu cita en la Estética para *${cita.servicio}* el día *${fecha}* a las *${hora}*. ¡Te esperamos!`;
    const urlWA = `https://wa.me/521${telLimpio}?text=${encodeURIComponent(mensaje)}`;
    window.open(urlWA, '_blank');
  };

  return (
      <div className="space-y-8 pb-16">
        {/* Encabezado minimalista */}
        <header className="border-b border-arena pb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-caramelo font-medium">
              Calendario & Reservas
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-carbon tracking-tight mt-1 flex items-center gap-2.5">
              <CalendarDays className="w-6 h-6 text-espresso" strokeWidth={1.8} />
              <span>Agenda de Citas</span>
            </h1>
          </div>
          <span className="text-xs text-cafe bg-crema-suave border border-arena px-3 py-1.5 rounded-full tabular-nums">
          {citas.length} {citas.length === 1 ? 'cita registrada' : 'citas registradas'}
        </span>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Formulario de Agendamiento */}
          <form
              onSubmit={handleAgendar}
              className="lg:col-span-5 bg-marfil border border-arena rounded-2xl p-6 space-y-4"
          >
            <div className="border-b border-arena pb-3.5">
              <h2 className="font-semibold text-base text-carbon flex items-center gap-2">
                <Plus size={18} className="text-caramelo" />
                <span>Agendar Nueva Cita</span>
              </h2>
              <p className="text-xs text-cafe mt-0.5">
                El sistema verifica automáticamente empalmes de horario.
              </p>
            </div>

            {error && (
                <div className="flex items-start gap-2 bg-vino-bg border border-vino/20 text-vino text-xs rounded-lg p-3">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
            )}

            {exito && (
                <div className="flex items-start gap-2 bg-oliva-bg border border-oliva/20 text-oliva text-xs rounded-lg p-3">
                  <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                  <span>{exito}</span>
                </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-cafe">Nombre del cliente</label>
              <input
                  type="text"
                  placeholder="Ej. Mariana López"
                  required
                  className="input-editorial min-h-[46px]"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-cafe">Teléfono (10 dígitos)</label>
              <input
                  type="tel"
                  placeholder="5512345678"
                  required
                  className="input-editorial min-h-[46px]"
                  value={clienteTelefono}
                  onChange={(e) => setClienteTelefono(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-cafe">Servicio</label>
              <input
                  type="text"
                  placeholder="Ej. Tinte completo, Corte, Peinado"
                  required
                  className="input-editorial min-h-[46px]"
                  value={servicio}
                  onChange={(e) => setServicio(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-cafe">Inicio</label>
                <input
                    type="datetime-local"
                    required
                    className="input-editorial min-h-[46px]"
                    value={fechaHoraInicio}
                    onChange={(e) => setFechaHoraInicio(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-cafe">Fin</label>
                <input
                    type="datetime-local"
                    required
                    className="input-editorial min-h-[46px]"
                    value={fechaHoraFin}
                    onChange={(e) => setFechaHoraFin(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-espresso w-full min-h-[46px] mt-2">
              {loading ? 'Validando horario...' : 'Confirmar Cita'}
            </button>
          </form>

          {/* Lista de Citas */}
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-semibold text-base text-carbon">Citas Agendadas</h2>

            {cargandoLista ? (
                <p className="text-sm text-cafe py-8 text-center bg-marfil border border-arena rounded-2xl">
                  Cargando agenda...
                </p>
            ) : citas.length === 0 ? (
                <div className="bg-marfil border border-arena rounded-2xl p-8 text-center">
                  <p className="text-sm text-cafe">No hay citas registradas por el momento.</p>
                </div>
            ) : (
                <div className="space-y-3">
                  {citas.map((c) => (
                      <div
                          key={c.idCita}
                          className="bg-marfil border border-arena rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-champagne transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-semibold text-base text-carbon">{c.clienteNombre}</h3>
                            <span className="text-[11px] font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-crema-suave border border-arena text-cafe">
                        {c.estado || 'PENDIENTE'}
                      </span>
                          </div>

                          <p className="text-caramelo font-medium text-sm">{c.servicio}</p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-cafe tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-cafe-claro" />
                        {new Date(c.fechaHoraInicio).toLocaleString('es-MX', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        –{' '}
                        {new Date(c.fechaHoraFin).toLocaleTimeString('es-MX', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>

                            {c.clienteTelefono && (
                                <span className="flex items-center gap-1.5">
                          <Phone size={13} className="text-cafe-claro" />
                                  {c.clienteTelefono}
                        </span>
                            )}
                          </div>
                        </div>

                        {c.clienteTelefono && (
                            <button
                                type="button"
                                onClick={() => enviarRecordatorioWhatsApp(c)}
                                className="btn-outline text-xs py-2 px-3.5 shrink-0 border-oliva/30 text-oliva hover:bg-oliva-bg"
                            >
                              <MessageSquare size={15} />
                              <span>Recordatorio</span>
                            </button>
                        )}
                      </div>
                  ))}
                </div>
            )}
          </section>
        </div>
      </div>
  );
}