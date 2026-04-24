import CompInput from './CompInput';
import CompTitle from './CompTitle';
export default ({ value, onChange }) => {
    return (
        <div className='Description container'>
            <CompTitle title={'Enter description'} />
            <CompInput 
                type={'textarea'}
                placeholder={'lorem'}
                value={value}
                onChange={onChange}
            />
        </div>
    )
}