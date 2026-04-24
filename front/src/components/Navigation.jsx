import '../styles/Navigation.scss';
import Button from './Button';
import { useNavigate } from "react-router-dom";

export default () => {

    const navigate = useNavigate();

    const els = [
        {
            title: 'Add',
            to: '/'
        },
        {
            title: 'List',
            to: '/All'
        }
    ]

    return (
        <div className='Navigation container'>
            {
                els.map(el => <Button text={el.title} onClick={() => navigate(el.to)}/>)
            }
        </div>
    )
}