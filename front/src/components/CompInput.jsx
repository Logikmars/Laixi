import '../styles/CompInput.scss';

export default function CompInput({ type, placeholder, value, onChange }) {
    return (
        type === 'textarea' ? 
        <textarea 
            className='CompInput' 
            placeholder={placeholder}
            value={value}
            onChange={onChange}
        ></textarea>
        :
        <input
            className='CompInput'
            type={type}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
        />
    );
}