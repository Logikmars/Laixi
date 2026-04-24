import '../styles/Button.scss';
export default ({ text, onClick }) => {
    return (
        <button className='Button container' onClick={onClick}>{text}</button>
    )
}